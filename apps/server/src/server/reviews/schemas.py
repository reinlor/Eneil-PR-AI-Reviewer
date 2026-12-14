from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class RepositorySummary(BaseModel):
    id: int
    name: str
    full_name: str
    private: bool
    html_url: str
    updated_at: datetime


class PullRequestSummary(BaseModel):
    number: int
    title: str
    state: str
    user_login: str
    html_url: str
    created_at: datetime
    updated_at: datetime
    head_sha: str


class ChangedFileItem(BaseModel):
    filename: str
    status: str
    additions: int
    deletions: int
    patch: str | None = None


class PullRequestDetail(PullRequestSummary):
    body: str | None = None
    files: list[ChangedFileItem] = Field(default_factory=list)


class ReviewComment(BaseModel):
    file_path: str = Field(description="Relative path of the modified file.")
    line_number: int = Field(description="Line number in the new version of the file.")
    severity: Literal["info", "warning", "critical"] = Field(
        description="Severity level of the issue found."
    )
    title: str = Field(description="Short one-line title for the issue.")
    comment: str = Field(description="Detailed explanation and suggested fix.")


class PullRequestReviewRequest(BaseModel):
    post_to_github: bool = False


class PullRequestReviewResult(BaseModel):
    summary: str = Field(description="High-level summary of the pull request changes.")
    approval_status: Literal["APPROVE", "REQUEST_CHANGES", "COMMENT"]
    comments: list[ReviewComment] = Field(default_factory=list)
    posted_to_github: bool = False
