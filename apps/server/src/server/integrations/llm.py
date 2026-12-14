from google import genai
from google.genai import types

from server.config import settings
from server.exceptions import LLMReviewError
from server.reviews.schemas import PullRequestReviewResult

SYSTEM_INSTRUCTION = """You are a senior software engineer performing a thorough, constructive Pull Request code review.
Focus on bugs, security vulnerabilities, race conditions, performance bottlenecks, edge cases, and maintainability.
Ignore minor formatting nitpicks unless they harm readability.
Only comment on lines that appear in the provided diff, and provide concrete code fixes when suggesting changes."""


class GeminiReviewerClient:
    def __init__(self, api_key: str | None = None, model: str | None = None) -> None:
        key = api_key or settings.GEMINI_API_KEY.get_secret_value()
        self.client = genai.Client(api_key=key)
        self.model = model or settings.GEMINI_MODEL

    async def review_diff(
        self,
        pr_title: str,
        pr_description: str | None,
        diff_content: str,
    ) -> PullRequestReviewResult:
        if not diff_content.strip():
            return PullRequestReviewResult(
                summary="No reviewable code changes were found in this pull request.",
                approval_status="COMMENT",
            )

        prompt = (
            f"### Pull Request Title\n{pr_title}\n\n"
            f"### Description\n{pr_description or 'No description provided.'}\n\n"
            f"### Unified Diff\n```diff\n{diff_content}\n```"
        )

        try:
            response = await self.client.aio.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    temperature=0.2,
                    response_mime_type="application/json",
                    response_schema=PullRequestReviewResult,
                ),
            )

            if response.parsed is not None:
                return PullRequestReviewResult.model_validate(response.parsed)

            if not response.text:
                raise LLMReviewError("Gemini returned an empty review response.")

            return PullRequestReviewResult.model_validate_json(response.text)
        except LLMReviewError:
            raise
        except Exception as exc:
            raise LLMReviewError() from exc


gemini_reviewer = GeminiReviewerClient()
