"""Gemini AI program explanation service using the official Python Google GenAI SDK.

Security invariants:
- Reads GEMINI_API_KEY exclusively from server environment/config; never exposed to client.
- Never executes faculty-submitted or student-submitted source code.
- Enforces strict structured JSON output and validates all line ranges against
  the actual line count of the submitted source code before returning.
"""

from __future__ import annotations

import json
import os
import time
from typing import Any


class AIExplanationError(Exception):
    """Raised when AI explanation generation fails or returns invalid structured output."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.status_code = status_code


def _build_numbered_code(source_code: str) -> tuple[str, int]:
    lines = source_code.splitlines()
    numbered = "\n".join(f"{idx}: {line}" for idx, line in enumerate(lines, start=1))
    return numbered, len(lines)


def validate_ai_explanation_payload(raw_data: Any, total_lines: int) -> dict[str, Any]:
    """Validate and normalize structured JSON returned by Gemini.

    Rejects malformed payloads and strips any line_explanations referencing lines
    outside 1..total_lines so the system never invents explanations for nonexistent lines.
    """
    if not isinstance(raw_data, dict):
        raise AIExplanationError("AI returned a non-object JSON payload.", status_code=502)

    if total_lines < 1:
        raise AIExplanationError("Source code must contain at least one line.", status_code=400)

    def _as_str(key: str, default: str = "") -> str:
        val = raw_data.get(key, default)
        if val is None:
            return default
        if isinstance(val, list):
            return "\n".join(str(item).strip() for item in val if str(item).strip())
        return str(val).strip()

    # Algorithm steps
    raw_algo = raw_data.get("algorithm", [])
    if isinstance(raw_algo, str):
        algo_steps = [line.strip() for line in raw_algo.splitlines() if line.strip()]
    elif isinstance(raw_algo, list):
        algo_steps = [str(step).strip() for step in raw_algo if str(step).strip()]
    else:
        algo_steps = []

    # Line-by-line explanations strictly bounded to 1..total_lines
    raw_lines = raw_data.get("line_explanations")
    if not isinstance(raw_lines, list):
        raise AIExplanationError("AI response is missing a valid 'line_explanations' list.", status_code=502)

    valid_line_explanations: list[dict[str, Any]] = []
    for item in raw_lines:
        if not isinstance(item, dict):
            continue
        try:
            start_line = int(item.get("start_line"))
            end_line = int(item.get("end_line"))
        except (TypeError, ValueError):
            continue

        explanation_text = str(item.get("explanation", "")).strip()
        if not explanation_text:
            continue

        # Never invent explanations for lines outside the actual source code
        if start_line < 1 or start_line > total_lines or end_line < 1 or end_line > total_lines:
            continue
        if end_line < start_line:
            start_line, end_line = end_line, start_line

        try:
            seq = int(item.get("sequence_number", len(valid_line_explanations) + 1))
        except (TypeError, ValueError):
            seq = len(valid_line_explanations) + 1

        valid_line_explanations.append(
            {
                "start_line": start_line,
                "end_line": end_line,
                "explanation": explanation_text,
                "sequence_number": seq,
            }
        )

    if not valid_line_explanations:
        raise AIExplanationError(
            "AI did not return any valid line explanations matching your source code lines.",
            status_code=502,
        )

    valid_line_explanations.sort(key=lambda x: (x["sequence_number"], x["start_line"], x["end_line"]))
    for idx, item in enumerate(valid_line_explanations, start=1):
        item["sequence_number"] = idx

    # Viva questions (expecting up to 10 Q&A pairs)
    raw_viva = raw_data.get("viva_questions", [])
    viva_questions: list[dict[str, str]] = []
    if isinstance(raw_viva, list):
        for qa in raw_viva[:12]:
            if not isinstance(qa, dict):
                continue
            q_text = str(qa.get("question", "")).strip()
            a_text = str(qa.get("answer", "")).strip()
            if q_text and a_text:
                viva_questions.append({"question": q_text, "answer": a_text})

    time_c = _as_str("time_complexity", "O(n)")
    time_r = _as_str("time_complexity_reasoning")
    space_c = _as_str("space_complexity", "O(1)")
    space_r = _as_str("space_complexity_reasoning")

    combined_complexity = " ".join(part for part in [time_r, space_r] if part).strip()

    return {
        "aim": _as_str("aim"),
        "problem_statement": _as_str("problem_statement"),
        "algorithm": "\n".join(algo_steps),
        "line_explanations": valid_line_explanations,
        "variables_and_functions": _as_str("variables_and_functions"),
        "loops_and_conditions": _as_str("loops_and_conditions"),
        "execution_walkthrough": _as_str("execution_walkthrough"),
        "sample_input": _as_str("sample_input"),
        "expected_output": _as_str("expected_output"),
        "time_complexity": time_c,
        "time_complexity_reasoning": time_r,
        "space_complexity": space_c,
        "space_complexity_reasoning": space_r,
        "complexity_explanation": combined_complexity,
        "viva_questions": viva_questions,
    }


def generate_program_explanation(
    *,
    title: str,
    programming_language: str,
    source_code: str,
    api_key: str | None = None,
    model_name: str | None = None,
) -> dict[str, Any]:
    """Call Gemini via the official google-genai SDK and return validated structured JSON."""
    cleaned_code = (source_code or "").rstrip()
    if not cleaned_code:
        raise AIExplanationError("Please paste source code before generating an AI explanation.", status_code=400)

    if len(cleaned_code) > 40_000:
        raise AIExplanationError("Source code exceeds the 40,000-character limit for AI analysis.", status_code=400)

    resolved_key = (api_key or os.environ.get("GEMINI_API_KEY", "")).strip()
    if not resolved_key:
        raise AIExplanationError(
            "GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment and retry.",
            status_code=503,
        )

    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise AIExplanationError(
            "Python Google GenAI SDK (google-genai) is not installed. Run: pip install -r requirements.txt",
            status_code=500,
        ) from exc

    numbered_code, total_lines = _build_numbered_code(cleaned_code)
    resolved_model = (model_name or os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")).strip()
    fallback_model = os.environ.get("GEMINI_FALLBACK_MODEL", "gemini-2.5-flash-lite").strip()

    response_schema = types.Schema(
        type=types.Type.OBJECT,
        required=[
            "aim",
            "problem_statement",
            "algorithm",
            "line_explanations",
            "variables_and_functions",
            "loops_and_conditions",
            "execution_walkthrough",
            "sample_input",
            "expected_output",
            "time_complexity",
            "time_complexity_reasoning",
            "space_complexity",
            "space_complexity_reasoning",
            "viva_questions",
        ],
        properties={
            "aim": types.Schema(type=types.Type.STRING),
            "problem_statement": types.Schema(type=types.Type.STRING),
            "algorithm": types.Schema(
                type=types.Type.ARRAY,
                items=types.Schema(type=types.Type.STRING),
            ),
            "line_explanations": types.Schema(
                type=types.Type.ARRAY,
                items=types.Schema(
                    type=types.Type.OBJECT,
                    required=["start_line", "end_line", "explanation", "sequence_number"],
                    properties={
                        "start_line": types.Schema(type=types.Type.INTEGER),
                        "end_line": types.Schema(type=types.Type.INTEGER),
                        "explanation": types.Schema(type=types.Type.STRING),
                        "sequence_number": types.Schema(type=types.Type.INTEGER),
                    },
                ),
            ),
            "variables_and_functions": types.Schema(type=types.Type.STRING),
            "loops_and_conditions": types.Schema(type=types.Type.STRING),
            "execution_walkthrough": types.Schema(type=types.Type.STRING),
            "sample_input": types.Schema(type=types.Type.STRING),
            "expected_output": types.Schema(type=types.Type.STRING),
            "time_complexity": types.Schema(type=types.Type.STRING),
            "time_complexity_reasoning": types.Schema(type=types.Type.STRING),
            "space_complexity": types.Schema(type=types.Type.STRING),
            "space_complexity_reasoning": types.Schema(type=types.Type.STRING),
            "viva_questions": types.Schema(
                type=types.Type.ARRAY,
                items=types.Schema(
                    type=types.Type.OBJECT,
                    required=["question", "answer"],
                    properties={
                        "question": types.Schema(type=types.Type.STRING),
                        "answer": types.Schema(type=types.Type.STRING),
                    },
                ),
            ),
        },
    )

    system_instruction = (
        "You are a senior university computer science laboratory professor helping faculty prepare "
        "accurate, student-friendly lab manuals. Analyze the provided source code statically "
        "(never assume external files or non-existent lines). "
        f"The code has EXACTLY {total_lines} lines numbered 1 through {total_lines}. "
        "Every entry in line_explanations MUST satisfy 1 <= start_line <= end_line <= total_lines. "
        "Group closely related lines when helpful, and cover the full program logically from top to bottom. "
        "Provide exactly 10 practical viva questions and concise answers relevant to this exact code."
    )

    user_prompt = (
        f"Program Title: {title or 'Laboratory Experiment'}\n"
        f"Programming Language: {programming_language or 'Unknown'}\n"
        f"Total Lines: {total_lines}\n\n"
        "Numbered Source Code:\n"
        f"{numbered_code}\n\n"
        "Generate the structured JSON explanation covering aim, problem_statement, step-by-step algorithm, "
        "line_explanations (strictly within lines 1..{total_lines}), variables_and_functions, "
        "loops_and_conditions, execution_walkthrough, sample_input, expected_output (when determinable), "
        "time_complexity + reasoning, space_complexity + reasoning, and 10 viva_questions."
    ).replace("{total_lines}", str(total_lines))

    client = genai.Client(api_key=resolved_key)
    generation_config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        response_mime_type="application/json",
        response_schema=response_schema,
    )

    # Retry temporary capacity/rate/server errors, then try a configured fallback model.
    # Do not retry authentication, permission, or invalid-request errors.
    models_to_try = [resolved_model]
    if fallback_model and fallback_model != resolved_model:
        models_to_try.append(fallback_model)

    last_error: Exception | None = None
    for model_index, candidate_model in enumerate(models_to_try):
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model=candidate_model,
                    contents=user_prompt,
                    config=generation_config,
                )
                last_error = None
                break
            except Exception as exc:
                last_error = exc
                message = str(exc).lower()
                status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
                transient = (
                    status in (429, 500, 502, 503, 504)
                    or any(token in message for token in (
                        "503", "unavailable", "high demand", "429", "resource_exhausted",
                        "500", "502", "504", "internal error", "temporarily",
                    ))
                )
                if not transient:
                    raise AIExplanationError(
                        f"Gemini request failed for model '{candidate_model}': {exc}. "
                        "Existing explanations were preserved; check the API key, model name, and project permissions.",
                        status_code=502,
                    ) from exc
                if attempt < 2:
                    time.sleep(2 ** attempt)
        if last_error is None:
            break
        # Move to fallback only after the primary model's retries are exhausted.

    if last_error is not None:
        raise AIExplanationError(
            "Gemini is temporarily unavailable on the primary and fallback models. "
            "Please wait a minute and retry. Existing explanations were preserved.",
            status_code=503,
        ) from last_error

    raw_text = (getattr(response, "text", None) or "").strip()
    if not raw_text:
        raise AIExplanationError(
            "Gemini returned an empty response. Existing explanations were preserved; please retry.",
            status_code=502,
        )

    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        raise AIExplanationError(
            "Gemini returned invalid JSON that could not be parsed. Existing explanations were preserved.",
            status_code=502,
        ) from exc

    return validate_ai_explanation_payload(parsed, total_lines)
