from typing import Literal

from fastapi import APIRouter

from server.reviews.schemas import (
    PullRequestDetail,
    PullRequestReviewRequest,
    PullRequestReviewResult,
    PullRequestSummary,
    RepositorySummary,
)
from server.reviews.service import (
    get_pull_request_detail,
    list_pull_requests,
    list_repositories,
    run_pr_review,
)

router = APIRouter(prefix="/github", tags=["GitHub & Reviews"])


@router.get("/repos", response_model=list[RepositorySummary])
async def get_repositories() -> list[RepositorySummary]:
    return await list_repositories()


@router.get(
    "/repos/{owner}/{repo}/pulls",
    response_model=list[PullRequestSummary],
)
async def get_pull_requests(
    owner: str,
    repo: str,
    state: Literal["open", "closed", "all"] = "open",
) -> list[PullRequestSummary]:
    return await list_pull_requests(owner, repo, state)


@router.get(
    "/repos/{owner}/{repo}/pulls/{pull_number}",
    response_model=PullRequestDetail,
)
async def get_pull_request(
    owner: str, repo: str, pull_number: int
) -> PullRequestDetail:
    return await get_pull_request_detail(owner, repo, pull_number)


@router.post(
    "/repos/{owner}/{repo}/pulls/{pull_number}/review",
    response_model=PullRequestReviewResult,
)
async def review_pull_request(
    owner: str,
    repo: str,
    pull_number: int,
    request: PullRequestReviewRequest,
) -> PullRequestReviewResult:
    return await run_pr_review(
        owner,
        repo,
        pull_number,
        post_to_github=request.post_to_github,
    )
