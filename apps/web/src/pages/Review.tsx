import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    ChevronDown,
    CircleCheck,
    Clock3,
    ExternalLink,
    FileCode2,
    GitPullRequest,
    MessageSquareText,
    Play,
    RefreshCw,
    Search,
    Sparkles,
    XCircle,
} from 'lucide-react'
import MainLayout from '@/components/layout/MainLayout'
import Button from '@/components/ui/Button'
import {
    fetchPullRequestDetail,
    fetchPullRequests,
    fetchRepositories,
    triggerPullRequestReview,
} from '@/features/review/api'
import DiffViewer from '@/features/review/components/DiffViewer'
import FindingCard from '@/features/review/components/FindingCard'
import SummaryCard from '@/features/review/components/SummaryCard'
import type {
    ApprovalStatus,
    FindingSeverity,
    PullRequestDetail,
    PullRequestReviewResult,
    PullRequestSummary,
    RepositorySummary,
    ReviewComment,
} from '@/features/review/types'

type FindingFilter = 'all' | FindingSeverity

const filterOptions: { value: FindingFilter; label: string }[] = [
    { value: 'all', label: 'All comments' },
    { value: 'critical', label: 'Critical' },
    { value: 'warning', label: 'Warnings' },
    { value: 'info', label: 'Suggestions' },
]

const approvalBadgeMeta: Record<
    ApprovalStatus,
    { label: string; className: string; icon: typeof CircleCheck }
> = {
    APPROVE: {
        label: 'Approve',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        icon: CircleCheck,
    },
    REQUEST_CHANGES: {
        label: 'Request changes',
        className: 'bg-red-50 text-red-700 ring-red-600/20',
        icon: XCircle,
    },
    COMMENT: {
        label: 'Comment',
        className: 'bg-sky-50 text-sky-700 ring-sky-600/20',
        icon: MessageSquareText,
    },
}

const fileStatusStyles: Record<string, string> = {
    added: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    removed: 'bg-red-50 text-red-700 ring-red-600/20',
    modified: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    renamed: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
}

function getFindingCounts(comments: readonly ReviewComment[]) {
    return comments.reduce(
        (counts, comment) => {
            counts[comment.severity] += 1
            return counts
        },
        { critical: 0, warning: 0, info: 0 },
    )
}

function formatDate(isoString: string): string {
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return isoString
    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date)
}

function splitFullName(fullName: string): { owner: string; repo: string } | null {
    const [owner, repo] = fullName.split('/')
    if (!owner || !repo) return null
    return { owner, repo }
}

function getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error && error.message.trim()) return error.message
    return fallback
}

function Review() {
    const [repositories, setRepositories] = useState<RepositorySummary[]>([])
    const [isLoadingRepos, setIsLoadingRepos] = useState(true)
    const [reposError, setReposError] = useState('')
    const [selectedRepoFullName, setSelectedRepoFullName] = useState('')

    const [pullRequests, setPullRequests] = useState<PullRequestSummary[]>([])
    const [isLoadingPulls, setIsLoadingPulls] = useState(false)
    const [pullsError, setPullsError] = useState('')
    const [selectedPullNumber, setSelectedPullNumber] = useState<number | null>(null)

    const [pullRequestDetail, setPullRequestDetail] = useState<PullRequestDetail | null>(
        null,
    )
    const [isLoadingDetail, setIsLoadingDetail] = useState(false)
    const [detailError, setDetailError] = useState('')

    const [selectedFilePath, setSelectedFilePath] = useState('')
    const [fileSearch, setFileSearch] = useState('')
    const [findingFilter, setFindingFilter] = useState<FindingFilter>('all')

    const [postToGitHub, setPostToGitHub] = useState(false)
    const [isReviewing, setIsReviewing] = useState(false)
    const [reviewError, setReviewError] = useState('')
    const [reviewResult, setReviewResult] = useState<PullRequestReviewResult | null>(null)

    const applyRepositories = useCallback((data: RepositorySummary[]) => {
        setRepositories(data)
        const nextRepo =
            data.find((repo) => repo.full_name === selectedRepoFullName)?.full_name ??
            data[0]?.full_name ??
            ''
        setSelectedRepoFullName(nextRepo)
        if (!nextRepo) {
            setPullRequests([])
            setSelectedPullNumber(null)
            setPullRequestDetail(null)
            setSelectedFilePath('')
        }
    }, [selectedRepoFullName])

    const loadRepositories = useCallback(async () => {
        setIsLoadingRepos(true)
        setReposError('')
        try {
            const data = await fetchRepositories()
            applyRepositories(data)
        } catch (error) {
            setReposError(
                getErrorMessage(error, 'Failed to load repositories from the server.'),
            )
            setRepositories([])
            setSelectedRepoFullName('')
            setPullRequests([])
            setSelectedPullNumber(null)
            setPullRequestDetail(null)
            setSelectedFilePath('')
        } finally {
            setIsLoadingRepos(false)
        }
    }, [applyRepositories])

    useEffect(() => {
        let cancelled = false
        fetchRepositories()
            .then((data) => {
                if (cancelled) return
                setRepositories(data)
                const initialRepo = data[0]?.full_name ?? ''
                setSelectedRepoFullName(initialRepo)
                if (initialRepo) {
                    setIsLoadingPulls(true)
                }
            })
            .catch((error: unknown) => {
                if (cancelled) return
                setReposError(
                    getErrorMessage(
                        error,
                        'Failed to load repositories from the server.',
                    ),
                )
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingRepos(false)
                }
            })
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        if (!selectedRepoFullName) return

        const parsed = splitFullName(selectedRepoFullName)
        if (!parsed) return

        let cancelled = false
        fetchPullRequests(parsed.owner, parsed.repo, 'open')
            .then((data) => {
                if (cancelled) return
                setPullRequests(data)
                const nextPull = data[0]?.number ?? null
                setSelectedPullNumber(nextPull)
                if (nextPull !== null) {
                    setIsLoadingDetail(true)
                }
            })
            .catch((error: unknown) => {
                if (cancelled) return
                setPullsError(
                    getErrorMessage(error, 'Failed to load open pull requests.'),
                )
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingPulls(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [selectedRepoFullName])

    useEffect(() => {
        if (!selectedRepoFullName || selectedPullNumber === null) return

        const parsed = splitFullName(selectedRepoFullName)
        if (!parsed) return

        let cancelled = false
        fetchPullRequestDetail(parsed.owner, parsed.repo, selectedPullNumber)
            .then((detail) => {
                if (cancelled) return
                setPullRequestDetail(detail)
                setSelectedFilePath(detail.files[0]?.filename ?? '')
            })
            .catch((error: unknown) => {
                if (cancelled) return
                setDetailError(
                    getErrorMessage(error, 'Failed to load pull request details.'),
                )
                setPullRequestDetail(null)
                setSelectedFilePath('')
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoadingDetail(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [selectedRepoFullName, selectedPullNumber])

    const files = useMemo(
        () => pullRequestDetail?.files ?? [],
        [pullRequestDetail],
    )

    const comments = useMemo(
        () => reviewResult?.comments ?? [],
        [reviewResult],
    )

    const findingCounts = useMemo(
        () => getFindingCounts(comments),
        [comments],
    )

    const summaryTotals = useMemo(
        () => ({
            files: files.length,
            additions: files.reduce((total, file) => total + file.additions, 0),
            deletions: files.reduce((total, file) => total + file.deletions, 0),
        }),
        [files],
    )

    const filteredComments = useMemo(
        () =>
            findingFilter === 'all'
                ? comments
                : comments.filter((comment) => comment.severity === findingFilter),
        [comments, findingFilter],
    )

    const visibleFiles = useMemo(() => {
        const normalizedSearch = fileSearch.trim().toLowerCase()
        if (!normalizedSearch) return files
        return files.filter((file) =>
            file.filename.toLowerCase().includes(normalizedSearch),
        )
    }, [files, fileSearch])

    const selectedFile = useMemo(
        () =>
            files.find((file) => file.filename === selectedFilePath) ??
            files[0] ??
            null,
        [files, selectedFilePath],
    )

    const selectFile = useCallback((path: string) => {
        setSelectedFilePath(path)
        const diffElement = document.getElementById('diff-view')
        if (diffElement) {
            diffElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
    }, [])

    const handleRunReview = useCallback(
        async (event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            setReviewError('')

            const parsed = splitFullName(selectedRepoFullName)
            if (!parsed || selectedPullNumber === null) {
                setReviewError('Select a repository and an open pull request first.')
                return
            }

            setIsReviewing(true)
            try {
                const result = await triggerPullRequestReview(
                    parsed.owner,
                    parsed.repo,
                    selectedPullNumber,
                    postToGitHub,
                )
                setReviewResult(result)
                setFindingFilter('all')
            } catch (error) {
                setReviewError(
                    getErrorMessage(
                        error,
                        'AI review failed. Check the server logs and try again.',
                    ),
                )
            } finally {
                setIsReviewing(false)
            }
        },
        [postToGitHub, selectedPullNumber, selectedRepoFullName],
    )

    const handleRepoChange = useCallback(
        (event: React.ChangeEvent<HTMLSelectElement>) => {
            const nextRepo = event.target.value
            setSelectedRepoFullName(nextRepo)
            setPullRequests([])
            setSelectedPullNumber(null)
            setPullRequestDetail(null)
            setSelectedFilePath('')
            setPullsError('')
            setDetailError('')
            setReviewResult(null)
            setReviewError('')
            setFileSearch('')
            setFindingFilter('all')
            setIsLoadingPulls(Boolean(nextRepo))
            setIsLoadingDetail(false)
        },
        [],
    )

    const handlePullChange = useCallback(
        (event: React.ChangeEvent<HTMLSelectElement>) => {
            const value = event.target.value
            const nextPull = value ? Number.parseInt(value, 10) : null
            setSelectedPullNumber(nextPull)
            setPullRequestDetail(null)
            setSelectedFilePath('')
            setDetailError('')
            setReviewResult(null)
            setReviewError('')
            setFindingFilter('all')
            setIsLoadingDetail(nextPull !== null)
        },
        [],
    )

    const approvalMeta = reviewResult
        ? approvalBadgeMeta[reviewResult.approval_status]
        : null
    const ApprovalIcon = approvalMeta?.icon

    return (
        <MainLayout>
            <main
                id="review"
                className="min-h-screen bg-slate-50 text-slate-900"
            >
                <div className="mx-auto max-w-7xl px-4 pb-12 pt-20 sm:px-6 sm:pt-8 lg:px-8">
                    <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-indigo-700">
                                Pull request review
                            </p>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Review a GitHub pull request
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                                Choose a repository and an open pull request, inspect its
                                changed files, and generate an AI-assisted code review.
                            </p>
                        </div>
                        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                            <Sparkles aria-hidden="true" className="size-3.5" />
                            Live GitHub API
                        </span>
                    </header>

                    <section
                        aria-labelledby="selection-heading"
                        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2
                                    id="selection-heading"
                                    className="text-base font-semibold text-slate-950"
                                >
                                    Select pull request
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Connected repositories and open pull requests are
                                    fetched from your FastAPI backend.
                                </p>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void loadRepositories()}
                                disabled={isLoadingRepos || isReviewing}
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={`size-4 ${isLoadingRepos ? 'animate-spin' : ''}`}
                                />
                                Refresh repos
                            </Button>
                        </div>

                        {reposError && (
                            <div
                                role="alert"
                                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                            >
                                <AlertCircle
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-red-600"
                                />
                                <span>{reposError}</span>
                            </div>
                        )}

                        <form onSubmit={handleRunReview} className="mt-5 space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="repository"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        GitHub repository
                                    </label>
                                    <select
                                        id="repository"
                                        name="repository"
                                        value={selectedRepoFullName}
                                        onChange={handleRepoChange}
                                        disabled={isLoadingRepos || repositories.length === 0 || isReviewing}
                                        className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                                    >
                                        {isLoadingRepos && (
                                            <option value="">Loading repositories…</option>
                                        )}
                                        {!isLoadingRepos && repositories.length === 0 && (
                                            <option value="">No repositories found</option>
                                        )}
                                        {repositories.map((repo) => (
                                            <option key={repo.id} value={repo.full_name}>
                                                {repo.full_name}
                                                {repo.private ? ' (private)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="pull-request"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Open pull request
                                    </label>
                                    <select
                                        id="pull-request"
                                        name="pullRequest"
                                        value={selectedPullNumber ?? ''}
                                        onChange={handlePullChange}
                                        disabled={
                                            !selectedRepoFullName ||
                                            isLoadingPulls ||
                                            pullRequests.length === 0 ||
                                            isReviewing
                                        }
                                        className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                                    >
                                        {!selectedRepoFullName && (
                                            <option value="">Select a repository first</option>
                                        )}
                                        {selectedRepoFullName && isLoadingPulls && (
                                            <option value="">Loading open PRs…</option>
                                        )}
                                        {selectedRepoFullName &&
                                            !isLoadingPulls &&
                                            pullRequests.length === 0 && (
                                                <option value="">
                                                    No open pull requests
                                                </option>
                                            )}
                                        {pullRequests.map((pr) => (
                                            <option key={pr.number} value={pr.number}>
                                                #{pr.number} — {pr.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {pullsError && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                                >
                                    <AlertCircle
                                        aria-hidden="true"
                                        className="mt-0.5 size-4 shrink-0 text-red-600"
                                    />
                                    <span>{pullsError}</span>
                                </div>
                            )}

                            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={postToGitHub}
                                        onChange={(event) =>
                                            setPostToGitHub(event.target.checked)
                                        }
                                        disabled={isReviewing}
                                        className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span>Post comments to GitHub</span>
                                </label>

                                <Button
                                    type="submit"
                                    size="sm"
                                    isLoading={isReviewing}
                                    disabled={
                                        !selectedRepoFullName ||
                                        selectedPullNumber === null ||
                                        isLoadingDetail
                                    }
                                    className="w-full sm:w-auto"
                                >
                                    {isReviewing ? (
                                        'Generating AI review…'
                                    ) : (
                                        <>
                                            <Play aria-hidden="true" className="size-4" />
                                            Run AI Review
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>

                        {reviewError && (
                            <div
                                role="alert"
                                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                            >
                                <AlertCircle
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-red-600"
                                />
                                <span>{reviewError}</span>
                            </div>
                        )}

                        {reviewResult && approvalMeta && ApprovalIcon && (
                            <div
                                role="status"
                                className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${approvalMeta.className}`}
                                        >
                                            <ApprovalIcon
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            {approvalMeta.label}
                                        </span>
                                        <span className="text-xs font-medium text-slate-500">
                                            {reviewResult.comments.length} inline comment
                                            {reviewResult.comments.length === 1 ? '' : 's'}
                                        </span>
                                    </div>
                                    {reviewResult.posted_to_github && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                            <CircleCheck
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Posted to GitHub
                                        </span>
                                    )}
                                </div>
                                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">
                                    {reviewResult.summary}
                                </p>
                            </div>
                        )}
                    </section>

                    {detailError && (
                        <div
                            role="alert"
                            className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                            <AlertCircle
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-red-600"
                            />
                            <span>{detailError}</span>
                        </div>
                    )}

                    {isLoadingDetail && (
                        <section
                            aria-live="polite"
                            className="mt-6 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm"
                        >
                            <span
                                aria-hidden="true"
                                className="mx-auto block size-6 animate-spin rounded-full border-2 border-indigo-600 border-r-transparent"
                            />
                            <p className="mt-3 text-sm font-medium text-slate-700">
                                Loading pull request details and diffs…
                            </p>
                        </section>
                    )}

                    {!isLoadingDetail && !pullRequestDetail && !detailError && (
                        <section className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                            <GitPullRequest
                                aria-hidden="true"
                                className="mx-auto size-8 text-slate-400"
                            />
                            <h2 className="mt-3 text-sm font-semibold text-slate-900">
                                No pull request selected
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Select a repository with an open pull request above to
                                inspect its changed files and run an AI review.
                            </p>
                        </section>
                    )}

                    {!isLoadingDetail && pullRequestDetail && (
                        <>
                            <section aria-label="Pull request summary" className="mt-6">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                                        <h2 className="text-lg font-semibold text-slate-950">
                                            {pullRequestDetail.title}
                                        </h2>
                                        <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                            PR #{pullRequestDetail.number}
                                        </span>
                                    </div>
                                    <a
                                        href={pullRequestDetail.html_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                                    >
                                        View on GitHub
                                        <ExternalLink
                                            aria-hidden="true"
                                            className="size-3.5"
                                        />
                                    </a>
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                                    <span>
                                        {selectedRepoFullName} · opened by{' '}
                                        <span className="font-medium text-slate-700">
                                            @{pullRequestDetail.user_login}
                                        </span>
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs">
                                        <Clock3 aria-hidden="true" className="size-3.5" />
                                        Updated {formatDate(pullRequestDetail.updated_at)}
                                    </span>
                                </div>

                                {pullRequestDetail.body && (
                                    <p className="mt-3 max-w-4xl whitespace-pre-line rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600 shadow-sm">
                                        {pullRequestDetail.body}
                                    </p>
                                )}

                                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                                    <SummaryCard
                                        label="Files changed"
                                        value={summaryTotals.files.toString()}
                                        icon={
                                            <FileCode2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        }
                                    />
                                    <SummaryCard
                                        label="Additions"
                                        value={`+${summaryTotals.additions}`}
                                        tone="green"
                                        icon={
                                            <ArrowUp
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        }
                                    />
                                    <SummaryCard
                                        label="Deletions"
                                        value={`-${summaryTotals.deletions}`}
                                        tone="red"
                                        icon={
                                            <ArrowDown
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        }
                                    />
                                    <SummaryCard
                                        label="AI comments"
                                        value={comments.length.toString()}
                                        icon={
                                            <Sparkles
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        }
                                    />
                                </div>
                            </section>

                            <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
                                <section
                                    aria-labelledby="files-heading"
                                    className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                                >
                                    <header className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                                        <div>
                                            <h2
                                                id="files-heading"
                                                className="font-semibold text-slate-950"
                                            >
                                                Changed files
                                            </h2>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Select a file to inspect its diff.
                                            </p>
                                        </div>
                                        <label className="relative block w-full sm:max-w-56">
                                            <span className="sr-only">
                                                Search changed files
                                            </span>
                                            <Search
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                                            />
                                            <input
                                                type="search"
                                                value={fileSearch}
                                                onChange={(event) =>
                                                    setFileSearch(event.target.value)
                                                }
                                                placeholder="Filter files"
                                                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                            />
                                        </label>
                                    </header>

                                    <ul
                                        aria-label="Changed files"
                                        className="divide-y divide-slate-100"
                                    >
                                        {visibleFiles.map((file) => {
                                            const isSelected =
                                                selectedFile?.filename === file.filename
                                            const badgeClass =
                                                fileStatusStyles[file.status] ??
                                                'bg-slate-100 text-slate-700 ring-slate-600/20'

                                            return (
                                                <li key={file.filename}>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            selectFile(file.filename)
                                                        }
                                                        aria-pressed={isSelected}
                                                        className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 sm:px-5 ${
                                                            isSelected
                                                                ? 'bg-indigo-50/70'
                                                                : 'hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        <span className="flex min-w-0 items-center gap-2.5">
                                                            <FileCode2
                                                                aria-hidden="true"
                                                                className="size-4 shrink-0 text-slate-400"
                                                            />
                                                            <span className="truncate text-sm font-medium text-slate-800">
                                                                {file.filename}
                                                            </span>
                                                            <span
                                                                className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset sm:inline-flex ${badgeClass}`}
                                                            >
                                                                {file.status}
                                                            </span>
                                                        </span>
                                                        <span className="flex shrink-0 items-center gap-2 text-xs font-medium tabular-nums">
                                                            <span className="text-emerald-700">
                                                                +{file.additions}
                                                            </span>
                                                            <span className="text-red-700">
                                                                -{file.deletions}
                                                            </span>
                                                            <ChevronDown
                                                                aria-hidden="true"
                                                                className={`hidden size-4 text-slate-400 transition-transform sm:block ${
                                                                    isSelected
                                                                        ? 'rotate-180'
                                                                        : ''
                                                                }`}
                                                            />
                                                        </span>
                                                    </button>
                                                </li>
                                            )
                                        })}
                                        {visibleFiles.length === 0 && (
                                            <li className="px-5 py-8 text-center text-sm text-slate-500">
                                                {files.length === 0
                                                    ? 'No changed files reported for this pull request.'
                                                    : `No changed files match “${fileSearch}”.`}
                                            </li>
                                        )}
                                    </ul>

                                    {selectedFile && (
                                        <section
                                            id="diff-view"
                                            aria-labelledby="diff-heading"
                                            className="border-t border-slate-200"
                                        >
                                            <header className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 sm:px-5">
                                                <h3
                                                    id="diff-heading"
                                                    className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800"
                                                >
                                                    <FileCode2
                                                        aria-hidden="true"
                                                        className="size-4 shrink-0 text-slate-500"
                                                    />
                                                    <span className="truncate">
                                                        {selectedFile.filename}
                                                    </span>
                                                </h3>
                                                <span className="shrink-0 text-xs tabular-nums text-slate-500">
                                                    +{selectedFile.additions} / -
                                                    {selectedFile.deletions}
                                                </span>
                                            </header>
                                            <DiffViewer
                                                file={selectedFile}
                                                comments={comments}
                                            />
                                        </section>
                                    )}
                                </section>

                                <section
                                    aria-labelledby="findings-heading"
                                    className="min-w-0"
                                >
                                    <header className="rounded-t-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h2
                                                    id="findings-heading"
                                                    className="font-semibold text-slate-950"
                                                >
                                                    AI review comments
                                                </h2>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    {reviewResult
                                                        ? `${comments.length} comment${comments.length === 1 ? '' : 's'} across ${files.length} file${files.length === 1 ? '' : 's'}`
                                                        : 'Run an AI review to analyze this pull request.'}
                                                </p>
                                            </div>
                                            <Sparkles
                                                aria-hidden="true"
                                                className="mt-0.5 size-5 shrink-0 text-indigo-600"
                                            />
                                        </div>

                                        {reviewResult && (
                                            <div
                                                className="mt-4 flex flex-wrap gap-2"
                                                aria-label="Filter comments"
                                            >
                                                {filterOptions.map((option) => (
                                                    <button
                                                        key={option.value}
                                                        type="button"
                                                        onClick={() =>
                                                            setFindingFilter(option.value)
                                                        }
                                                        aria-pressed={
                                                            findingFilter === option.value
                                                        }
                                                        className={`min-h-9 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
                                                            findingFilter === option.value
                                                                ? 'bg-slate-900 text-white'
                                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                        }`}
                                                    >
                                                        {option.label}
                                                        {option.value === 'all'
                                                            ? ` (${comments.length})`
                                                            : ` (${findingCounts[option.value]})`}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </header>

                                    <div
                                        aria-live="polite"
                                        className="space-y-3 rounded-b-2xl border-x border-b border-slate-200 bg-slate-100/70 p-3 sm:p-4"
                                    >
                                        {isReviewing && (
                                            <div className="rounded-xl border border-dashed border-indigo-300 bg-white px-4 py-8 text-center">
                                                <span
                                                    aria-hidden="true"
                                                    className="mx-auto block size-5 animate-spin rounded-full border-2 border-indigo-600 border-r-transparent"
                                                />
                                                <p className="mt-3 text-sm font-medium text-slate-700">
                                                    Analyzing pull request diff with AI…
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    This can take up to a minute for
                                                    larger PRs.
                                                </p>
                                            </div>
                                        )}

                                        {!isReviewing && !reviewResult && (
                                            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
                                                Click <strong>Run AI Review</strong> above
                                                to generate a summary and inline comments.
                                            </p>
                                        )}

                                        {!isReviewing &&
                                            reviewResult &&
                                            filteredComments.map((comment, index) => (
                                                <FindingCard
                                                    key={`${comment.file_path}-${comment.line_number}-${index}`}
                                                    finding={comment}
                                                    onSelectFile={selectFile}
                                                />
                                            ))}

                                        {!isReviewing &&
                                            reviewResult &&
                                            filteredComments.length === 0 && (
                                                <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
                                                    {comments.length === 0
                                                        ? 'No inline issues were reported by the AI review.'
                                                        : 'No comments in this category.'}
                                                </p>
                                            )}
                                    </div>
                                </section>
                            </div>
                        </>
                    )}
                </div>
            </main>
        </MainLayout>
    )
}

export default Review
