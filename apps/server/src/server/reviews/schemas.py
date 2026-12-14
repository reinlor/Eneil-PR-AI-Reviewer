from typing import Literal
from pydantic import BaseModel, Field


class ReviewComment(BaseModel):
    file_path: str = Field(description="Relative path of the modified file.")
    line_number: int = Field(description="Line number in the new version of the file.")
    severity: Literal["info", "warning", "critical"] = Field(
        description="Severity level of the issue found."
    )
    title: str = Field(description="Short one-line title for the issue.")
    comment: str = Field(description="Detailed explanation and suggested fix.")


class PullRequestReviewResult(BaseModel):
    summary: str = Field(description="High-level summary of the pull request changes.")
    approval_status: Literal["APPROVE", "REQUEST_CHANGES", "COMMENT"] = Field(
        description="Overall recommendation for the PR."
    )
    comments: list[ReviewComment] = Field(
        default_factory=list,
        description="Actionable inline code review comments.",
    )
