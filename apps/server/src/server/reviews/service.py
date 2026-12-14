from server.integrations.github import github_client
from server.integrations.llm import gemini_reviewer
from server.reviews.schemas import PullRequestReviewResult


async def run_pr_review(
    owner: str,
    repo: str,
    pull_number: int,
    post_to_github: bool = False,
) -> PullRequestReviewResult:
    pr = await github_client.get_pull_request(owner, repo, pull_number)
    files = await github_client.get_pull_request_files(owner, repo, pull_number)
    diff_text = github_client.build_unified_diff(files)

    result = await gemini_reviewer.review_diff(
        pr_title=pr["title"],
        pr_description=pr.get("body"),
        diff_content=diff_text,
    )

    if post_to_github:
        await github_client.post_review(owner, repo, pull_number, result)

    return result