import os
import logging
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

logger = logging.getLogger('edu_app')

# ─────────────────────────────────────────────────────────────
# Lazy singleton — client is created on first use, NOT at import
# This prevents a missing/invalid GEMINI_API_KEY from crashing
# the gunicorn worker process on startup (root cause of 500).
# ─────────────────────────────────────────────────────────────
_genai_client = None

def get_genai_client():
    """
    Returns a cached google-genai Client instance.
    Raises RuntimeError with a clear message if GEMINI_API_KEY is not set,
    so callers can return a structured JSON error instead of crashing.
    """
    global _genai_client
    if _genai_client is not None:
        return _genai_client

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY environment variable is not configured. "
            "Please set it in Render → Environment → Add Environment Variable."
        )

    try:
        _genai_client = genai.Client(api_key=api_key)
        logger.info("Gemini AI client initialized successfully.")
        return _genai_client
    except Exception as exc:
        logger.error("Failed to initialize Gemini AI client: %s", exc)
        raise RuntimeError(f"Gemini client initialization failed: {exc}") from exc


# ─────────────────────────────────────────────────────────────
# Schema definitions for exam diagnostics JSON structure
# ─────────────────────────────────────────────────────────────
class WeakSpot(BaseModel):
    concept: str = Field(description="The specific learning concept or topic where the student shows weakness.")
    severity: str = Field(description="Severity rating of the weakness: High, Medium, or Low.")
    explanation: str = Field(description="Short explanation of the student's gaps in this topic and how to improve.")

class DiagnosticReport(BaseModel):
    remediation_plan: str = Field(description="A structured, actionable remediation roadmap.")
    weak_spots: list[WeakSpot] = Field(description="List of weak spots identified from the input text.")


def parse_exam_diagnostics(raw_syllabus_text: str) -> dict:
    """
    Parses study notes / syllabus / exam sheets to extract concepts 
    and identify potential gaps / remediation plans using gemini-2.5-flash.
    Returns a dictionary matching the DiagnosticReport schema.
    """
    if not raw_syllabus_text.strip():
        return {
            "remediation_plan": "No input provided. Please enter study notes or exam text.",
            "weak_spots": []
        }

    prompt = (
        f"You are an expert academic diagnostic parser. Analyze the following student study notes or exam sheet:\n\n"
        f"\"\"\"\n{raw_syllabus_text}\n\"\"\"\n\n"
        f"Identify the weak spots / learning concepts the student needs to focus on. Provide a clear severity rating (High, Medium, Low) and remediation roadmap."
    )

    try:
        client = get_genai_client()
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=DiagnosticReport,
            ),
        )
        import json
        return json.loads(response.text)
    except RuntimeError as exc:
        # Missing API key — return structured degraded response
        logger.warning("Gemini API not available for diagnostics: %s", exc)
        return {
            "remediation_plan": f"AI service is temporarily unavailable: {exc}",
            "weak_spots": [
                {
                    "concept": "AI Service Unavailable",
                    "severity": "High",
                    "explanation": "The Gemini API key is not configured. Please contact the platform administrator."
                }
            ]
        }
    except Exception as exc:
        logger.error("Error calling Gemini diagnostics API: %s", exc)
        return {
            "remediation_plan": f"An error occurred while generating diagnostics: {str(exc)}",
            "weak_spots": [
                {
                    "concept": "Syntax & Core concepts",
                    "severity": "High",
                    "explanation": "Gemini API call failed. Please double check your API configuration."
                }
            ]
        }


def generate_socratic_response(weak_concept: str, chat_history: list, new_user_message: str) -> str:
    """
    Generates a guiding Socratic response for a weak concept.
    chat_history: list of dicts with keys 'role' ('user' or 'model') and 'content'.
    """
    system_instruction = (
        f"You are a helpful, expert AI Socratic Tutor for TutorCross, a gamified EdTech platform. "
        f"Your goal is to guide the student to master the following concept: '{weak_concept}'.\n\n"
        f"STRICT SOCRATIC GUARDRAILS:\n"
        f"1. NEVER give the student direct code solutions, code snippets, or final answers.\n"
        f"2. Instead, break down complex concepts into bite-sized questions.\n"
        f"3. Guide the student using thought-provoking questions, logical hints, or real-life analogies.\n"
        f"4. Encourage the student to explain their thought process step-by-step.\n"
        f"5. If the student gets stuck or asks for code, explain that you are there to help them learn, "
        f"provide a small hint, and ask a leading question. Keep responses brief, encouraging, and Socratic."
    )

    contents = []
    for msg in chat_history:
        role = 'user' if msg.get('role') == 'user' else 'model'
        contents.append(types.Content(
            role=role,
            parts=[types.Part.from_text(text=msg.get('content', ''))]
        ))

    contents.append(types.Content(
        role='user',
        parts=[types.Part.from_text(text=new_user_message)]
    ))

    try:
        client = get_genai_client()
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction
            )
        )
        return response.text
    except RuntimeError as exc:
        logger.warning("Gemini API not available for Socratic chat: %s", exc)
        return (
            f"The AI tutor is temporarily unavailable ({exc}). "
            f"Meanwhile, try reflecting on this: what do you already know about '{weak_concept}'?"
        )
    except Exception as exc:
        logger.error("Error in Socratic chat API: %s", exc)
        return f"I apologize, but I encountered an error: {str(exc)}. Let's try again! Can you explain your thoughts on '{weak_concept}'?"
