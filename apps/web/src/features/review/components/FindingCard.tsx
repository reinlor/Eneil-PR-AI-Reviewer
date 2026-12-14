import type { ReviewFinding, FindingSeverity } from "../types"
import { AlertTriangle, Info, FileCode2 } from "lucide-react"

const severityLabels: Record<FindingSeverity, string> = {
    critical: 'Critical',
    warning: 'Warning',
    info: 'Suggestion',
}

const severityStyles: Record<FindingSeverity, string> = {
    critical: 'bg-red-50 text-red-700 ring-red-600/20',
    warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
}

export default function FindingCard({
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