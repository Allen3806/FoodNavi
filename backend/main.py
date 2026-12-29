# main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "https://foodnavi-web.onrender.com",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)

class RequestData(BaseModel):
    steps: int
    sleep: float
    user_preference: str = None  # 선택 사항
    language: str = "ko"

def call_ai(steps, sleep, user_preference, language):
    preference_text = f"사용자가 원하는 음식 스타일은 '{user_preference}'입니다." if user_preference else ""
    
    prompt = f"""
사용자의 하루 걸음 수는 {steps}걸음이고
수면 시간은 {sleep}시간입니다.
{preference_text}

조건:
- 음식 이름만 출력
- 설명 절대 금지
- 괄호 사용 금지
- 번호 리스트 형식으로 출력

답변 언어: {language}
"""
    try:
        response = client.chat.completions.create(
    model="openai/gpt-oss-20b",
    messages=[
        {
            "role": "system",
            "content": "너는 건강한 식생활을 돕는 AI 식단 추천 도우미다."
        },
        {
            "role": "user",
            "content": prompt
        }
    ],
    temperature=0.1
)
        return response.choices[0].message.content
    except Exception as e:
        return f"AI 호출 중 오류가 발생했습니다: {str(e)}"

@app.post("/recommend")
def recommend(data: RequestData):
    result = call_ai(data.steps, data.sleep, data.user_preference, data.language)
    return {
        "recommended_text": result
    }