
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv
import os
import re

load_dotenv()

app = FastAPI(title="FoodNavi API")

# CORS 설정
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

# Groq AI 연결
client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)


class RequestData(BaseModel):
    steps: int
    sleep: float
    user_preference: str = None
    language: str = "ko"


def call_ai(steps, sleep, user_preference, language):

    # 언어 설정
    if language == "en":
        response_language = "English"
    else:
        response_language = "Korean"

    # 사용자 취향
    preference = user_preference.strip() if user_preference else "특별한 선호 없음"

    system_prompt = """
You are FoodNavi, a thoughtful and friendly food recommendation assistant.

Your job is to recommend practical, varied and enjoyable food options.

Follow these rules:

1. Consider the user's daily steps and sleep hours as general lifestyle context.
2. Never make medical diagnoses or claim that the user has a nutrient deficiency.
3. Do not assume that more steps always means more food is needed.
4. Prioritize the user's stated food preferences.
5. Recommend a variety of foods rather than repeating similar dishes.
6. Include a balanced mix of ingredients and food types when appropriate.
7. Recommend realistic foods that are easy to find or prepare.
8. Avoid presenting the recommendations as strict dietary rules.
9. Do not focus on weight loss, calorie restriction or body shape.
10. Give a short, specific reason for each recommendation.

The recommendations should feel personal and useful,
not like a generic list copied from a food database.
"""

    user_prompt = f"""
Please recommend 5 food options based on the following information.

[User information]
- Daily steps: {steps}
- Sleep duration: {sleep} hours
- Food preference: {preference}

[Requirements]
- Respond in {response_language}.
- Recommend exactly 5 different foods or dishes.
- Make the recommendations diverse.
- Prioritize the user's food preference.
- Briefly explain why each food is a suitable option.
- Avoid repeating the same main ingredient.
- Do not invent health conditions or nutritional deficiencies.
- Use natural and friendly language.

[Output format]

1. Food name
   Recommendation reason

2. Food name
   Recommendation reason

Continue until 5 recommendations are provided.
"""

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": user_prompt
                }
            ],
            temperature=0.7,
            max_tokens=1000
        )

        result = response.choices[0].message.content.strip()

        # 마크다운 강조 표시 제거
        result = re.sub(r"\*\*(.*?)\*\*", r"\1", result)
        result = re.sub(r"\*(.*?)\*", r"\1", result)

        return result

    except Exception as e:
        print(f"AI Error: {e}")
        return "AI 추천을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."


@app.post("/recommend")
def recommend(data: RequestData):

    result = call_ai(
        data.steps,
        data.sleep,
        data.user_preference,
        data.language
    )

    return {
        "recommended_text": result
    }


@app.get("/")
def home():
    return {
        "message": "FoodNavi API is running!"
    }
