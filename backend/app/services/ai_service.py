"""
AI service for CV analysis, skill extraction, scoring, and content generation.
Supports both OpenAI (GPT-4o) and Google Gemini with automatic fallback.
"""
import json
import re
from datetime import datetime, timezone
from typing import Any
from tenacity import retry, stop_after_attempt, wait_exponential

from app.core.config import settings

# Lazy imports to avoid import errors when keys are not set
_openai_client = None
_gemini_model = None


def _get_openai():
    global _openai_client
    if _openai_client is None and settings.OPENAI_API_KEY:
        from openai import AsyncOpenAI
        _openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    return _openai_client


def _get_gemini():
    global _gemini_model
    if _gemini_model is None and settings.GEMINI_API_KEY:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        _gemini_model = genai.GenerativeModel(settings.GEMINI_MODEL)
    return _gemini_model


CV_EXTRACTION_PROMPT = """
You are an expert HR analyst. Analyze the following CV text and extract structured information.
Return ONLY valid JSON with exactly this structure (no markdown, no explanation):

{
  "summary": "2-3 sentence professional summary",
  "current_title": "current or most recent job title",
  "current_company": "current or most recent company",
  "years_of_experience": 5.0,
  "education_level": "Bachelor|Master|PhD|Vocational|Other",
  "skills": [
    {"name": "Python", "level": "expert|advanced|intermediate|beginner"}
  ],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "start_date": "2020-01",
      "end_date": "2023-06",
      "current": false,
      "description": "Key responsibilities and achievements"
    }
  ],
  "education": [
    {
      "degree": "B.Sc. Computer Science",
      "institution": "TU Berlin",
      "year": 2018
    }
  ],
  "languages": [
    {"lang": "German", "level": "native|fluent|professional|conversational|basic"}
  ],
  "certifications": ["AWS Certified Solutions Architect"]
}

CV Text:
"""

HR_SUMMARY_PROMPT = """
You are a senior HR manager. Based on the extracted candidate profile, write:

1. **HR Summary** (3-4 sentences): A compelling summary for internal use, highlighting top strengths and fit.
2. **Interview Questions** (5 targeted questions based on their background)
3. **Strengths** (3-5 bullet points)
4. **Red Flags** (if any – be objective, max 3)

Return ONLY valid JSON:
{
  "hr_summary": "...",
  "interview_questions": ["Q1?", "Q2?", "Q3?", "Q4?", "Q5?"],
  "strengths": ["strength 1", "strength 2"],
  "red_flags": ["flag 1"]
}

Candidate Profile:
"""

SCORING_PROMPT = """
You are an ATS scoring engine. Score this candidate (0-100) for the job.
Return ONLY valid JSON:

{
  "total_score": 78,
  "breakdown": {
    "skills_match": 85,
    "experience_match": 75,
    "education_match": 70,
    "language_match": 80
  },
  "recommendation": "strong_yes|yes|maybe|no",
  "reasoning": "Brief explanation in 2 sentences"
}

Job Requirements:
{job_description}

Candidate Profile:
{candidate_profile}
"""


def _parse_json_response(text: str) -> dict:
    """Extract JSON from LLM response, handling markdown code blocks."""
    text = text.strip()
    # Remove markdown code blocks if present
    text = re.sub(r"^```(?:json)?\n?", "", text)
    text = re.sub(r"\n?```$", "", text)
    return json.loads(text)


@retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=2, max=10))
async def extract_profile_from_cv(cv_text: str) -> dict[str, Any]:
    """Extract structured profile from raw CV text using LLM."""
    prompt = CV_EXTRACTION_PROMPT + cv_text[:8000]  # Limit tokens

    result = await _call_llm(prompt)
    return _parse_json_response(result)


@retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=2, max=10))
async def generate_hr_content(profile: dict) -> dict[str, Any]:
    """Generate HR summary, interview questions, strengths, red flags."""
    prompt = HR_SUMMARY_PROMPT + json.dumps(profile, ensure_ascii=False)
    result = await _call_llm(prompt)
    return _parse_json_response(result)


@retry(stop=stop_after_attempt(2), wait=wait_exponential(multiplier=1, min=2, max=10))
async def score_candidate(candidate_profile: dict, job_description: str) -> dict[str, Any]:
    """Score a candidate against a job and return structured result."""
    prompt = SCORING_PROMPT.format(
        job_description=job_description[:3000],
        candidate_profile=json.dumps(candidate_profile, ensure_ascii=False)[:3000],
    )
    result = await _call_llm(prompt)
    return _parse_json_response(result)


async def generate_email_from_template(
    template_body: str,
    context: dict,
) -> str:
    """Use AI to personalize a template with candidate/job context."""
    prompt = f"""
Personalize this email template using the provided context.
Make it warm, professional and specific. Return ONLY the email body text.

Template:
{template_body}

Context:
{json.dumps(context, ensure_ascii=False)}
"""
    return await _call_llm(prompt)


async def _call_llm(prompt: str) -> str:
    """Call OpenAI first, fall back to Gemini if unavailable."""
    openai = _get_openai()
    if openai:
        response = await openai.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=2048,
        )
        return response.choices[0].message.content or ""

    gemini = _get_gemini()
    if gemini:
        response = gemini.generate_content(prompt)
        return response.text

    raise RuntimeError("No AI provider configured. Set OPENAI_API_KEY or GEMINI_API_KEY.")
