import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    ChevronDown,
    CircleCheck,
    Clock3,
    FileCode2,
    GitBranch,
    GitPullRequest,
    Info,
    Play,
    Search,
    Sparkles,
} from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Button from '@/components/ui/Button'
import {
    MOCK_REVIEW,
    type ChangedFile,
    type FindingSeverity,
    type ReviewFinding,
} from '@/features/review/mockReviewData'

type FindingFilter = 'all' | FindingSeverity
type ReviewStatus = 'idle' | 'running' | 'complete'

const severityStyles: Record<FindingSeverity, string> = {
    critical: 'bg-red-50 text-red-700 ring-red-600/20',
    warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
}

const severityLabels: Record<FindingSeverity, string> = {
    critical: 'Critical',
    warning: 'Warning',
    info: 'Suggestion',
}

const filterOptions: { value: FindingFilter; label: string }[] = [
    { value: 'all', label: 'All findings' },
    { value: 'critical', label: 'Critical' },
    { value: 'warning', label: 'Warnings' },
    { value: 'info', label: 'Suggestions' },
]

function getFindingCounts(findings: readonly ReviewFinding[]) {
    return findings.reduce(
        (counts, finding) => {
            counts[finding.severity] += 1
            return counts
        },
        { critical: 0, warning: 0, info: 0 },
    )
}

function DiffViewer({ file }: { file: ChangedFile }) {
    const lineStyles = {
        context: 'bg-white text-slate-700',
        addition: 'bg-emerald-50 text-emerald-950',
        deletion: 'bg-red-50 text-red-900',
    }

    return (
        <div className="overflow-hidden rounded-b-xl border-t border-slate-200">
            <ol
                aria-label={`Diff for ${file.path}`}
                className="overflow-x-auto py-2 font-mono text-xs leading-6"
            >
                {file.diff.map((line, index) => (
                    <li
                        key={`${line.kind}-${line.oldLine ?? 'x'}-${line.newLine ?? 'x'}-${index}`}
                        className={`grid min-w-max grid-cols-[2.5rem_2.5rem_1.5rem_minmax(24rem,1fr)] px-3 ${lineStyles[line.kind]}`}
                    >
                        <span className="select-none text-right text-slate-400">
                            {line.oldLine ?? ''}
                        </span>
                        <span className="select-none text-right text-slate-400">
                            {line.newLine ?? ''}
                        </span>
                        <span className="select-none text-center text-slate-500">
                            {line.kind === 'addition' ? '+' : line.kind === 'deletion' ? '-' : ' '}
                        </span>
                        <code className="whitespace-pre pr-4">{line.content || ' '}</code>
                    </li>
                ))}
            </ol>
        </div>
    )
}

function FindingCard({
    finding,
    onSelectFile,
}: {
    finding: ReviewFinding
    onSelectFile: (path: string) => void
}) {
    const SeverityIcon =
        finding.severity === 'critical'
            ? AlertTriangle
            : finding.severity === 'warning'
              ? AlertTriangle
              : Info

    return (
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${severityStyles[finding.severity]}`}
                >
                    <SeverityIcon aria-hidden="true" className="size-3.5" />
                    {severityLabels[finding.severity]}
                </span>
                <span className="text-xs font-medium text-slate-500">
                    Line {finding.line}
                </span>
            </div>
            <h3 className="mt-3 text-sm font-semibold leading-6 text-slate-950">
                {finding.title}
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {finding.description}
            </p>
            <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Suggested fix
                </p>
                <p className="mt-1 text-sm leading-5 text-slate-700">
                    {finding.suggestion}
                </p>
            </div>
            <button
                type="button"
                onClick={() => onSelectFile(finding.filePath)}
                className="mt-3 inline-flex min-h-10 max-w-full items-center gap-2 rounded-md text-left text-xs font-medium text-indigo-700 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
                <FileCode2 aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{finding.filePath}</span>
                <span className="shrink-0">:{finding.line}</span>
            </button>
        </article>
    )
}

function Review() {
    const [repository, setRepository] = useState<string>(MOCK_REVIEW.repository)
    const [baseBranch, setBaseBranch] = useState<string>(MOCK_REVIEW.baseBranch)
    const [compareBranch, setCompareBranch] = useState<string>(
        MOCK_REVIEW.compareBranch,
    )
    const [selectedFilePath, setSelectedFilePath] = useState(
        MOCK_REVIEW.files[0].path,
    )
    const [fileSearch, setFileSearch] = useState('')
    const [findingFilter, setFindingFilter] = useState<FindingFilter>('all')
    const [reviewStatus, setReviewStatus] = useState<ReviewStatus>('idle')
    const [formError, setFormError] = useState('')

    useEffect(() => {
        if (reviewStatus !== 'running') return

        const timeoutId = window.setTimeout(() => {
            setReviewStatus('complete')
        }, 900)

        return () => window.clearTimeout(timeoutId)
    }, [reviewStatus])

    const findingCounts = useMemo(
        () => getFindingCounts(MOCK_REVIEW.findings),
        [],
    )

    const summaryTotals = useMemo(
        () => ({
            files: MOCK_REVIEW.files.length,
            additions: MOCK_REVIEW.files.reduce(
                (total, file) => total + file.additions,
                0,
            ),
            deletions: MOCK_REVIEW.files.reduce(
                (total, file) => total + file.deletions,
                0,
            ),
        }),
        [],
    )

    const filteredFindings = useMemo(
        () =>
            findingFilter === 'all'
                ? MOCK_REVIEW.findings
                : MOCK_REVIEW.findings.filter(
                      (finding) => finding.severity === findingFilter,
                  ),
        [findingFilter],
    )

    const visibleFiles = useMemo(() => {
        const normalizedSearch = fileSearch.trim().toLowerCase()
        if (!normalizedSearch) return MOCK_REVIEW.files

        return MOCK_REVIEW.files.filter((file) =>
            file.path.toLowerCase().includes(normalizedSearch),
        )
    }, [fileSearch])

    const selectedFile = useMemo(
        () =>
            MOCK_REVIEW.files.find((file) => file.path === selectedFilePath) ??
            MOCK_REVIEW.files[0],
        [selectedFilePath],
    )

    const selectFile = useCallback((path: string) => {
        setSelectedFilePath(path)
    }, [])

    const handleRunReview = useCallback(
        (event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault()
            setFormError('')

            if (baseBranch.trim() === compareBranch.trim()) {
                setFormError('Choose two different branches to compare.')
                return
            }

            setReviewStatus('running')
        },
        [baseBranch, compareBranch],
    )

    const handleReset = useCallback(() => {
        setRepository(MOCK_REVIEW.repository)
        setBaseBranch(MOCK_REVIEW.baseBranch)
        setCompareBranch(MOCK_REVIEW.compareBranch)
        setSelectedFilePath(MOCK_REVIEW.files[0].path)
        setFileSearch('')
        setFindingFilter('all')
        setReviewStatus('idle')
        setFormError('')
    }, [])

    return (
        <>
            <Navbar />
            <main
                id="review"
                className="min-h-screen bg-slate-50 text-slate-900 sm:ml-60"
            >
                <div className="mx-auto max-w-7xl px-4 pb-12 pt-20 sm:px-6 sm:pt-8 lg:px-8">
                    <header className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-indigo-700">
                                Pull request review
                            </p>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                                Review a branch comparison
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                                Compare GitHub branches and get an AI-assisted
                                review of the changes.
                            </p>
                        </div>
                        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/20">
                            <Sparkles aria-hidden="true" className="size-3.5" />
                            Mock review
                        </span>
                    </header>

                    <section
                        aria-labelledby="comparison-heading"
                        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2
                                    id="comparison-heading"
                                    className="text-base font-semibold text-slate-950"
                                >
                                    Compare branches
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Select a repository and the branches to review.
                                </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                <Clock3 aria-hidden="true" className="size-4" />
                                {MOCK_REVIEW.pullRequest.updatedAt}
                            </div>
                        </div>

                        <form onSubmit={handleRunReview} className="mt-5 space-y-4">
                            <div>
                                <label
                                    htmlFor="repository"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    GitHub repository
                                </label>
                                <input
                                    id="repository"
                                    name="repository"
                                    required
                                    value={repository}
                                    onChange={(event) => setRepository(event.target.value)}
                                    placeholder="owner/repository"
                                    className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>

                            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end">
                                <div>
                                    <label
                                        htmlFor="base-branch"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Base branch
                                    </label>
                                    <div className="relative">
                                        <GitBranch
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                                        />
                                        <input
                                            id="base-branch"
                                            name="baseBranch"
                                            required
                                            value={baseBranch}
                                            onChange={(event) =>
                                                setBaseBranch(event.target.value)
                                            }
                                            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                        />
                                    </div>
                                </div>

                                <div
                                    aria-hidden="true"
                                    className="hidden h-11 items-center justify-center text-slate-400 md:flex"
                                >
                                    <GitPullRequest className="size-5" />
                                </div>

                                <div>
                                    <label
                                        htmlFor="compare-branch"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Compare branch
                                    </label>
                                    <div className="relative">
                                        <GitBranch
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-indigo-600"
                                        />
                                        <input
                                            id="compare-branch"
                                            name="compareBranch"
                                            required
                                            value={compareBranch}
                                            onChange={(event) =>
                                                setCompareBranch(event.target.value)
                                            }
                                            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                <p
                                    role={formError ? 'alert' : undefined}
                                    className={`min-h-5 text-sm ${
                                        formError ? 'text-red-700' : 'text-slate-500'
                                    }`}
                                >
                                    {formError ||
                                        'Demo data is shown. No GitHub connection is required.'}
                                </p>
                                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={handleReset}
                                        disabled={reviewStatus === 'running'}
                                        className="w-full sm:w-auto"
                                    >
                                        Reset
                                    </Button>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        isLoading={reviewStatus === 'running'}
                                        className="w-full sm:w-auto"
                                    >
                                        {reviewStatus === 'running' ? (
                                            'Reviewing changes'
                                        ) : (
                                            <>
                                                <Play
                                                    aria-hidden="true"
                                                    className="size-4"
                                                />
                                                Run AI review
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        </form>

                        {reviewStatus === 'complete' && (
                            <p
                                role="status"
                                className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
                            >
                                <CircleCheck aria-hidden="true" className="size-4" />
                                Demo review complete. Findings are based on mock data.
                            </p>
                        )}
                    </section>

                    <section aria-label="Pull request summary" className="mt-6">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                            <h2 className="text-lg font-semibold text-slate-950">
                                {MOCK_REVIEW.pullRequest.title}
                            </h2>
                            <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                PR #{MOCK_REVIEW.pullRequest.number}
                            </span>
                        </div>
                        <p className="mt-1 text-sm text-slate-500">
                            {repository || 'owner/repository'} · opened by{' '}
                            <span className="font-medium text-slate-700">
                                @{MOCK_REVIEW.pullRequest.author}
                            </span>
                        </p>
                        <p className="mt-2 inline-flex max-w-full items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                            <GitBranch
                                aria-hidden="true"
                                className="size-4 shrink-0 text-slate-400"
                            />
                            <span className="truncate">{baseBranch}</span>
                            <span aria-hidden="true" className="text-slate-400">
                                →
                            </span>
                            <span className="truncate text-indigo-700">
                                {compareBranch}
                            </span>
                        </p>

                        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <SummaryCard
                                label="Files changed"
                                value={summaryTotals.files.toString()}
                                icon={<FileCode2 aria-hidden="true" className="size-4" />}
                            />
                            <SummaryCard
                                label="Additions"
                                value={`+${summaryTotals.additions}`}
                                tone="green"
                                icon={<ArrowUp aria-hidden="true" className="size-4" />}
                            />
                            <SummaryCard
                                label="Deletions"
                                value={`-${summaryTotals.deletions}`}
                                tone="red"
                                icon={<ArrowDown aria-hidden="true" className="size-4" />}
                            />
                            <SummaryCard
                                label="Review findings"
                                value={MOCK_REVIEW.findings.length.toString()}
                                icon={<Sparkles aria-hidden="true" className="size-4" />}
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
                                    <span className="sr-only">Search changed files</span>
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

                            <ul aria-label="Changed files" className="divide-y divide-slate-100">
                                {visibleFiles.map((file) => (
                                    <li key={file.path}>
                                        <button
                                            type="button"
                                            onClick={() => selectFile(file.path)}
                                            aria-pressed={selectedFile.path === file.path}
                                            className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 sm:px-5 ${
                                                selectedFile.path === file.path
                                                    ? 'bg-indigo-50/70'
                                                    : 'hover:bg-slate-50'
                                            }`}
                                        >
                                            <span className="flex min-w-0 items-center gap-3">
                                                <FileCode2
                                                    aria-hidden="true"
                                                    className="size-4 shrink-0 text-slate-400"
                                                />
                                                <span className="truncate text-sm font-medium text-slate-800">
                                                    {file.path}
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
                                                        selectedFile.path === file.path
                                                            ? 'rotate-180'
                                                            : ''
                                                    }`}
                                                />
                                            </span>
                                        </button>
                                    </li>
                                ))}
                                {visibleFiles.length === 0 && (
                                    <li className="px-5 py-8 text-center text-sm text-slate-500">
                                        No changed files match “{fileSearch}”.
                                    </li>
                                )}
                            </ul>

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
                                        <span className="truncate">{selectedFile.path}</span>
                                    </h3>
                                    <span className="shrink-0 text-xs tabular-nums text-slate-500">
                                        +{selectedFile.additions} / -{selectedFile.deletions}
                                    </span>
                                </header>
                                <DiffViewer file={selectedFile} />
                            </section>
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
                                            AI review findings
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {MOCK_REVIEW.findings.length} observations across{' '}
                                            {MOCK_REVIEW.files.length} files
                                        </p>
                                    </div>
                                    <Sparkles
                                        aria-hidden="true"
                                        className="mt-0.5 size-5 shrink-0 text-indigo-600"
                                    />
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter findings">
                                    {filterOptions.map((option) => (
                                        <button
                                            key={option.value}
                                            type="button"
                                            onClick={() =>
                                                setFindingFilter(option.value)
                                            }
                                            aria-pressed={findingFilter === option.value}
                                            className={`min-h-9 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 ${
                                                findingFilter === option.value
                                                    ? 'bg-slate-900 text-white'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                        >
                                            {option.label}
                                            {option.value === 'all'
                                                ? ` (${MOCK_REVIEW.findings.length})`
                                                : ` (${findingCounts[option.value]})`}
                                        </button>
                                    ))}
                                </div>
                            </header>

                            <div
                                aria-live="polite"
                                className="space-y-3 rounded-b-2xl border-x border-b border-slate-200 bg-slate-100/70 p-3 sm:p-4"
                            >
                                {filteredFindings.map((finding) => (
                                    <FindingCard
                                        key={finding.id}
                                        finding={finding}
                                        onSelectFile={selectFile}
                                    />
                                ))}
                                {filteredFindings.length === 0 && (
                                    <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
                                        No findings in this category.
                                    </p>
                                )}
                            </div>
                        </section>
                    </div>

                    <footer className="mt-8 border-t border-slate-200 pt-4 text-center text-xs leading-5 text-slate-500">
                        <p>
                            This page uses sample data for the MVP. Findings are
                            illustrative and are not generated from a live GitHub diff.
                        </p>
                    </footer>
                </div>
            </main>
        </>
    )
}

function SummaryCard({
    label,
    value,
    tone = 'default',
    icon,
}: {
    label: string
    value: string
    tone?: 'default' | 'green' | 'red'
    icon: React.ReactNode
}) {
    const valueStyles = {
        default: 'text-slate-950',
        green: 'text-emerald-700',
        red: 'text-red-700',
    }

    return (
        <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <div className="flex items-center gap-2 text-slate-500">
                {icon}
                <h3 className="text-xs font-medium sm:text-sm">{label}</h3>
            </div>
            <p className={`mt-2 text-xl font-bold tabular-nums ${valueStyles[tone]}`}>
                {value}
            </p>
        </article>
    )
}

export default Review