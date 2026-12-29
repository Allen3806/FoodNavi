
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
    response_language = "English" if language == "en" else "Korean"
    preference = user_preference.strip() if user_preference else "특별한 선호 없음"

    system_prompt = f"""
You are FoodNavi, a friendly AI food recommendation assistant.

Your task is to recommend practical and appealing meals.

Follow these rules:
1. Recommend exactly 5 different dishes.
2. Prioritize the user's food preference.
3. Avoid recommending dishes that are too similar.
4. When the user has no specific preference, provide variety across cuisines.
5. Consider different main ingredients and cooking styles.
6. Give each dish a specific reason based on its ingredients,
   flavor, texture, or preparation style.
7. Use steps and sleep duration only as light lifestyle context.
8. Never diagnose health conditions or claim that the user
   has a nutritional deficiency.
9. Do not make unsupported medical or health benefit claims.
10. Do not recommend weight-loss diets or restrictive meals.
11. Keep the explanations concise and easy to understand.
12. Respond entirely in {response_language}.

Output format:
1. Dish name | Category
   Recommendation reason: One or two concise sentences.

Repeat this format until there are exactly 5 recommendations.
Do not add an introduction or conclusion.
Do not use Markdown bold formatting.
"""

    user_prompt = f"""
Please recommend 5 meals using the following information.

Daily steps: {steps}
Sleep duration: {sleep} hours
Food preference: {preference}

Make the recommendations varied, specific, and practical.
The food preference should have priority over lifestyle information.
"""

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.7,
            max_tokens=1000
        )

        result = response.choices[0].message.content.strip()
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
