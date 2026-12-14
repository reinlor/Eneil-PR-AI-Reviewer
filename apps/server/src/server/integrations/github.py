from pathlib import Path
from typing import Any

import httpx
from pydantic import BaseModel

from server.config import settings
from server.reviews.schemas import PullRequestReviewResult

GITHUB_API_BASE = "https://api.github.com"

# Skip lockfiles and generated assets so LLM context stays focused on real code
IGNORED_FILENAMES = {
    "package-lock.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "uv.lock",
    "poetry.lock",
    "Cargo.lock",
    "go.sum",
}
IGNORED_EXTENSIONS = {".min.js", ".min.css", ".map", ".svg", ".png", ".jpg", ".pdf"}


class GitHubPullRequestFile(BaseModel):
    filename: str
    status: str  # "added", "modified", "removed", "renamed"
    additions: int
    deletions: int
    patch: str | None = None


class GitHubClient:
    def __init__(self, default_token: str | None = None) -> None:
        self.default_token = default_token or settings.GITHUB_TOKEN.get_secret_value()

    def _build_headers(self, token: str | None = None) -> dict[str, str]:
        active_token = token or self.default_token
        return {
            "Authorization": f"Bearer {active_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        }

    async def list_repositories(self, token: str | None = None) -> list[dict[str, Any]]:
        """Fetches public and private repositories accessible to the token."""
        async with httpx.AsyncClient(base_url=GITHUB_API_BASE, timeout=15.0) as client:
            response = await client.get(
                "/user/repos",
                headers=self._build_headers(token),
                params={"visibility": "all", "sort": "updated", "per_page": 100},
            )
            response.raise_for_status()
            return response.json()

    async def list_pull_requests(
        self,
        owner: str,
        repo: str,
        state: str = "open",
        token: str | None = None,
    ) -> list[dict[str, Any]]:
        """Lists pull requests for a repository."""
        async with httpx.AsyncClient(base_url=GITHUB_API_BASE, timeout=15.0) as client:
            response = await client.get(
                f"/repos/{owner}/{repo}/pulls",
                headers=self._build_headers(token),
                params={"state": state, "per_page": 50},
            )
            response.raise_for_status()
            return response.json()

    async def get_pull_request(
        self,
        owner: str,
        repo: str,
        pull_number: int,
        token: str | None = None,
    ) -> dict[str, Any]:
        """Fetches metadata (title, body, head SHA) for a single pull request."""
        async with httpx.AsyncClient(base_url=GITHUB_API_BASE, timeout=15.0) as client:
            response = await client.get(
                f"/repos/{owner}/{repo}/pulls/{pull_number}",
                headers=self._build_headers(token),
            )
            response.raise_for_status()
            return response.json()

    async def get_pull_request_files(
        self,
        owner: str,
        repo: str,
        pull_number: int,
        token: str | None = None,
    ) -> list[GitHubPullRequestFile]:
        """Fetches changed files and unified diff patches for a PR, filtering out lockfiles."""
        async with httpx.AsyncClient(base_url=GITHUB_API_BASE, timeout=20.0) as client:
            response = await client.get(
                f"/repos/{owner}/{repo}/pulls/{pull_number}/files",
                headers=self._build_headers(token),
                params={"per_page": 100},
            )
            response.raise_for_status()

            files: list[GitHubPullRequestFile] = []
            for item in response.json():
                path = Path(item["filename"])
                if path.name in IGNORED_FILENAMES or path.suffix in IGNORED_EXTENSIONS:
                    continue
                files.append(GitHubPullRequestFile.model_validate(item))
            return files

    @staticmethod
    def build_unified_diff(files: list[GitHubPullRequestFile]) -> str:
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

        async with httpx.AsyncClient(base_url=GITHUB_API_BASE, timeout=20.0) as client:
            response = await client.post(
                f"/repos/{owner}/{repo}/pulls/{pull_number}/reviews",
                headers=self._build_headers(token),
                json=payload,
            )
            response.raise_for_status()
            return response.json()


github_client = GitHubClient()