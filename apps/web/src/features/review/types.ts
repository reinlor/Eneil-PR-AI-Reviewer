export type FindingSeverity = 'critical' | 'warning' | 'info'

export type ApprovalStatus = 'APPROVE' | 'REQUEST_CHANGES' | 'COMMENT'

export type DiffLine = {
    kind: 'context' | 'addition' | 'deletion' | 'hunk'
    oldLine?: number
    newLine?: number
    content: string
}

export type ChangedFile = {
    path: string
    additions: number
    deletions: number
    diff: DiffLine[]
}

export type ReviewFinding = {
    id: string
    severity: FindingSeverity
    title: string
    description: string
    filePath: string
    line: number
    suggestion: string
}

export type RepositorySummary = {
    id: number
    name: string
    full_name: string
    private: boolean
    html_url: string
    updated_at: string
}

export type PullRequestSummary = {
    number: number
    title: string
    state: string
    user_login: string
    html_url: string
    created_at: string
    updated_at: string
    head_sha: string
}

export type ChangedFileItem = {
    filename: string
    status: string
    additions: number
    deletions: number
    patch: string | null
}

export type PullRequestDetail = PullRequestSummary & {
    body: string | null
    files: ChangedFileItem[]
}

export type ReviewComment = {
    file_path: string
    line_number: number
    severity: FindingSeverity
    title: string
    comment: string
}

export type PullRequestReviewRequest = {
    post_to_github: boolean
}

export type PullRequestReviewResult = {
    summary: string
    approval_status: ApprovalStatus
    comments: ReviewComment[]
    posted_to_github: boolean
}
