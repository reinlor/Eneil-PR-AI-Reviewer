from server.integrations.github import github_client
from server.integrations.llm import gemini_reviewer
from server.reviews.schemas import (
    PullRequestDetail,
    PullRequestReviewResult,
    PullRequestSummary,
    RepositorySummary,
)


async def list_repositories() -> list[RepositorySummary]:
    repositories = await github_client.list_repositories()
    return [RepositorySummary.model_validate(repository) for repository in repositories]


async def list_pull_requests(
    owner: str, repo: str, state: str = "open"
) -> list[PullRequestSummary]:
    pull_requests = await github_client.list_pull_requests(owner, repo, state)
    return [
        PullRequestSummary(
            number=pull_request["number"],
            title=pull_request["title"],
            state=pull_request["state"],
            user_login=pull_request["user"]["login"],
            html_url=pull_request["html_url"],
            created_at=pull_request["created_at"],
            updated_at=pull_request["updated_at"],
            head_sha=pull_request["head"]["sha"],
        )
        for pull_request in pull_requests
    ]


async def get_pull_request_detail(
    owner: str, repo: str, pull_number: int
) -> PullRequestDetail:
    return await github_client.get_pull_request_detail(owner, repo, pull_number)


async def run_pr_review(
    owner: str,
    repo: str,
    pull_number: int,
    post_to_github: bool = False,
) -> PullRequestReviewResult:
    pr = await github_client.get_pull_request_detail(owner, repo, pull_number)
    diff_text = github_client.build_unified_diff(pr.files)

    result = await gemini_reviewer.review_diff(
        pr_title=pr.title,
        pr_description=pr.body,
        diff_content=diff_text,
    )

    if post_to_github:
        await github_client.post_review(owner, repo, pull_number, result)
        result = result.model_copy(update={"posted_to_github": True})

    return result