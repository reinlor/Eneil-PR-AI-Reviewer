import asyncio
from typing import Any

import httpx

from server.config import settings
from server.exceptions import GitHubAPIError
from server.reviews.schemas import (
    ChangedFileItem,
    PullRequestDetail,
    PullRequestReviewResult,
)

GITHUB_API_BASE = "https://api.github.com"

# Skip lockfiles and generated assets so LLM context stays focused on real code
IGNORED_FILENAMES = {
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "uv.lock",
    "poetry.lock",
    "cargo.lock",
    "go.sum",
}
IGNORED_EXTENSIONS = {
    ".map",
    ".svg",
    ".png",
    ".jpg",
    ".jpeg",
    ".bmp",
    ".tif",
    ".tiff",
    ".avif",
    ".heic",
    ".gif",
    ".webp",
    ".ico",
    ".pdf",
    ".zip",
    ".gz",
    ".woff",
    ".woff2",
    ".ttf",
    ".eot",
    ".bin",
    ".exe",
    ".dll",
    ".so",
    ".dylib",
    ".class",
    ".jar",
    ".wasm",
    ".mp3",
    ".mp4",
    ".mov",
    ".webm",
    ".wav",
    ".ogg",
    ".flac",
}


class GitHubClient:
    def __init__(self, default_token: str | None = None) -> None:
        self.default_token = default_token or settings.GITHUB_TOKEN.get_secret_value()

    def _build_headers(self, token: str | None = None) -> dict[str, str]:
        active_token = token if token is not None else self.default_token
        return {
            "Authorization": f"Bearer {active_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

    @staticmethod
    def _error_status(status_code: int) -> int:
        if status_code in (404, 422):
            return status_code
        return 502

    async def _get_json(
        self,
        path: str,
        *,
        token: str | None = None,
        params: dict[str, str | int] | None = None,
        timeout: float = 15.0,
    ) -> Any:
        try:
            async with httpx.AsyncClient(
                base_url=GITHUB_API_BASE, timeout=timeout
            ) as client:
                response = await client.get(
                    path, headers=self._build_headers(token), params=params
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPStatusError as exc:
            status_code = self._error_status(exc.response.status_code)
            detail = (
                "GitHub resource not found."
                if status_code == 404
                else "GitHub rejected the request."
                if status_code == 422
                else "GitHub API request failed."
            )
            raise GitHubAPIError(detail, status_code) from exc
        except httpx.RequestError as exc:
            raise GitHubAPIError("Could not connect to GitHub.") from exc

    async def list_repositories(self, token: str | None = None) -> list[dict[str, Any]]:
        """Fetches public and private repositories accessible to the token."""
        return await self._get_json(
            "/user/repos",
            token=token,
            params={"visibility": "all", "sort": "updated", "per_page": 100},
        )

    async def list_pull_requests(
        self,
        owner: str,
        repo: str,
        state: str = "open",
        token: str | None = None,
    ) -> list[dict[str, Any]]:
        """Lists pull requests for a repository."""
        return await self._get_json(
            f"/repos/{owner}/{repo}/pulls",
            token=token,
            params={"state": state, "per_page": 50},
        )

    async def get_pull_request_detail(
        self,
        owner: str,
        repo: str,
        pull_number: int,
        token: str | None = None,
    ) -> PullRequestDetail:
        """Fetches PR metadata and changed files concurrently."""
        metadata, files = await asyncio.gather(
            self._get_json(
                f"/repos/{owner}/{repo}/pulls/{pull_number}", token=token
            ),
            self.get_pull_request_files(owner, repo, pull_number, token=token),
        )
        return PullRequestDetail(
            number=metadata["number"],
            title=metadata["title"],
            state=metadata["state"],
            user_login=metadata["user"]["login"],
            html_url=metadata["html_url"],
            created_at=metadata["created_at"],
            updated_at=metadata["updated_at"],
            head_sha=metadata["head"]["sha"],
            body=metadata.get("body"),
            files=files,
        )

    async def get_pull_request_files(
        self,
        owner: str,
        repo: str,
        pull_number: int,
        token: str | None = None,
    ) -> list[ChangedFileItem]:
        """Fetches changed files and unified diff patches for a PR, filtering out lockfiles."""
        raw_files = await self._get_json(
            f"/repos/{owner}/{repo}/pulls/{pull_number}/files",
            token=token,
            params={"per_page": 100},
            timeout=20.0,
        )
        files: list[ChangedFileItem] = []
        for item in raw_files:
            filename = item["filename"]
            lower_filename = filename.lower()
            name = lower_filename.rsplit("/", 1)[-1]
            suffix = "." + name.rsplit(".", 1)[-1] if "." in name else ""
            if (
                name in IGNORED_FILENAMES
                or suffix in IGNORED_EXTENSIONS
                or ".min." in name
            ):
                continue
            files.append(ChangedFileItem.model_validate(item))
        return files

    @staticmethod
    def build_unified_diff(files: list[ChangedFileItem]) -> str:
        """Combines per-file patches into a single formatted diff string for Gemini."""
        chunks: list[str] = []
        for file in files:
            if not file.patch:
                continue
            chunks.append(
                f"--- a/{file.filename}\n"
                f"+++ b/{file.filename}\n"
                f"{file.patch}"
            )
        return "\n\n".join(chunks)

    async def post_review(
        self,
        owner: str,
        repo: str,
        pull_number: int,
        review: PullRequestReviewResult,
        token: str | None = None,
    ) -> dict[str, Any]:
        """Posts the AI summary and inline review comments directly onto the GitHub PR."""
        inline_comments = [
            {
                "path": c.file_path,
                "line": c.line_number,
                "side": "RIGHT",
                "body": f"**[{c.severity.upper()}] {c.title}**\n\n{c.comment}",
            }
            for c in review.comments
        ]

        payload: dict[str, Any] = {
            "body": f"## AI Pull Request Review\n\n{review.summary}",
            "event": review.approval_status,
            "comments": inline_comments,
        }

        try:
            async with httpx.AsyncClient(
                base_url=GITHUB_API_BASE, timeout=20.0
            ) as client:
                response = await client.post(
                    f"/repos/{owner}/{repo}/pulls/{pull_number}/reviews",
                    headers=self._build_headers(token),
                    json=payload,
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPStatusError as exc:
            status_code = self._error_status(exc.response.status_code)
            detail = (
                "GitHub resource not found."
                if status_code == 404
                else "GitHub rejected the review."
                if status_code == 422
                else "GitHub API request failed."
            )
            raise GitHubAPIError(detail, status_code) from exc
        except httpx.RequestError as exc:
            raise GitHubAPIError("Could not connect to GitHub.") from exc


github_client = GitHubClient()