import { api } from '@/lib/api'
import type {
    PullRequestDetail,
    PullRequestReviewRequest,
    PullRequestReviewResult,
    PullRequestSummary,
    RepositorySummary,
} from '../types'

export async function fetchRepositories(): Promise<RepositorySummary[]> {
    const response = await api.get<RepositorySummary[]>('/github/repos')
    return response.data
}

export async function fetchPullRequests(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'open',
): Promise<PullRequestSummary[]> {
    const response = await api.get<PullRequestSummary[]>(
        `/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
        { params: { state } },
    )
    return response.data
}

export async function fetchPullRequestDetail(
    owner: string,
    repo: string,
    pullNumber: number,
): Promise<PullRequestDetail> {
    const response = await api.get<PullRequestDetail>(
        `/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}`,
    )
    return response.data
}

export async function triggerPullRequestReview(
    owner: string,
    repo: string,
    pullNumber: number,
    postToGitHub = false,
): Promise<PullRequestReviewResult> {
    const payload: PullRequestReviewRequest = { post_to_github: postToGitHub }
    const response = await api.post<PullRequestReviewResult>(
        `/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls/${pullNumber}/review`,
        payload,
    )
    return response.data
}
