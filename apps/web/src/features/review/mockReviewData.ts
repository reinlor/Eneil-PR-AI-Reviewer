export type FindingSeverity = 'critical' | 'warning' | 'info'

export type DiffLine = {
    kind: 'context' | 'addition' | 'deletion'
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

export const MOCK_REVIEW = {
    repository: 'reinlor/Eneil-PR-AI-Reviewer',
    baseBranch: 'main',
    compareBranch: 'feature/review-dashboard',
    pullRequest: {
        number: 42,
        title: 'Add review dashboard and diff analysis',
        author: 'eneil',
        updatedAt: 'Updated 12 minutes ago',
    },
    files: [
        {
            path: 'src/api/review.ts',
            additions: 48,
            deletions: 12,
            diff: [
                { kind: 'context', oldLine: 1, newLine: 1, content: "import { createReview } from './client'" },
                { kind: 'context', oldLine: 2, newLine: 2, content: '' },
                { kind: 'deletion', oldLine: 3, content: 'export async function reviewPullRequest(id: string) {' },
                { kind: 'addition', newLine: 3, content: 'export async function reviewPullRequest(id: string, token: string) {' },
                { kind: 'context', oldLine: 4, newLine: 4, content: '    const pullRequest = await getPullRequest(id)' },
                { kind: 'deletion', oldLine: 5, content: '    return createReview(pullRequest)' },
                { kind: 'addition', newLine: 5, content: '    return createReview(pullRequest, token)' },
                { kind: 'context', oldLine: 6, newLine: 6, content: '}' },
            ],
        },
        {
            path: 'src/components/ReviewPanel.tsx',
            additions: 70,
            deletions: 8,
            diff: [
                { kind: 'context', oldLine: 1, newLine: 1, content: "import { useState } from 'react'" },
                { kind: 'context', oldLine: 2, newLine: 2, content: '' },
                { kind: 'addition', newLine: 3, content: 'type ReviewPanelProps = {' },
                { kind: 'addition', newLine: 4, content: '    pullRequestId: string' },
                { kind: 'addition', newLine: 5, content: '}' },
                { kind: 'context', oldLine: 3, newLine: 6, content: '' },
                { kind: 'deletion', oldLine: 4, content: 'export function ReviewPanel() {' },
                { kind: 'addition', newLine: 7, content: 'export function ReviewPanel({ pullRequestId }: ReviewPanelProps) {' },
                { kind: 'addition', newLine: 8, content: '    const [isLoading, setIsLoading] = useState(false)' },
                { kind: 'addition', newLine: 9, content: '    const handleReview = async () => {' },
                { kind: 'addition', newLine: 10, content: '        setIsLoading(true)' },
                { kind: 'addition', newLine: 11, content: '        await reviewPullRequest(pullRequestId)' },
                { kind: 'addition', newLine: 12, content: '        setIsLoading(false)' },
                { kind: 'addition', newLine: 13, content: '    }' },
                { kind: 'addition', newLine: 14, content: '    return <section />' },
            ],
        },
        {
            path: 'src/utils/diff.ts',
            additions: 24,
            deletions: 8,
            diff: [
                { kind: 'context', oldLine: 1, newLine: 1, content: 'export type DiffLine = {' },
                { kind: 'context', oldLine: 2, newLine: 2, content: "    kind: 'add' | 'remove' | 'context'" },
                { kind: 'context', oldLine: 3, newLine: 3, content: '    content: string' },
                { kind: 'context', oldLine: 4, newLine: 4, content: '}' },
                { kind: 'context', oldLine: 5, newLine: 5, content: '' },
                { kind: 'deletion', oldLine: 6, content: 'export function parseDiff(patch: string) {' },
                { kind: 'addition', newLine: 6, content: 'export function parseDiff(patch: string): DiffLine[] {' },
                { kind: 'addition', newLine: 7, content: '    return patch.split("\\n").map(parseLine)' },
            ],
        },
    ] satisfies ChangedFile[],
    findings: [
        {
            id: 'auth-token',
            severity: 'critical',
            title: 'Avoid sending the GitHub token to the review helper',
            description:
                'The token is passed as a positional argument to a helper that may log request parameters. Keep credentials in the authenticated client configuration instead.',
            filePath: 'src/api/review.ts',
            line: 5,
            suggestion: 'Pass an authenticated client to createReview rather than the raw token.',
        },
        {
            id: 'loading-error',
            severity: 'warning',
            title: 'Reset loading state when the review request fails',
            description:
                'If the request rejects before the loading state is cleared, the panel can remain disabled. Use a finally block to restore the state.',
            filePath: 'src/components/ReviewPanel.tsx',
            line: 11,
            suggestion: 'Wrap the async operation in try/finally and clear isLoading in finally.',
        },
        {
            id: 'diff-empty',
            severity: 'warning',
            title: 'Handle whitespace-only diff input',
            description:
                'An empty patch currently produces a line containing an empty string, which can be rendered as a misleading context row.',
            filePath: 'src/utils/diff.ts',
            line: 7,
            suggestion: 'Return an empty array when the trimmed patch is empty.',
        },
        {
            id: 'review-label',
            severity: 'info',
            title: 'Give the results section a stable accessible name',
            description:
                'A named section helps assistive-technology users navigate directly to the review output.',
            filePath: 'src/components/ReviewPanel.tsx',
            line: 14,
            suggestion: 'Keep a concise aria-label on the review results section.',
        },
    ] satisfies ReviewFinding[],
} as const
