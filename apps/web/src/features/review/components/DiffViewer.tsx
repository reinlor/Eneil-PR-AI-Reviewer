import { useMemo } from 'react'
import { AlertTriangle, FileQuestion, Info } from 'lucide-react'
import type { ChangedFileItem, DiffLine, FindingSeverity, ReviewComment } from '../types'

const lineStyles: Record<DiffLine['kind'], string> = {
    hunk: 'bg-indigo-50/70 text-indigo-800',
    context: 'bg-white text-slate-700',
    addition: 'bg-emerald-50 text-emerald-950',
    deletion: 'bg-red-50 text-red-900',
}

const inlineCommentStyles: Record<FindingSeverity, string> = {
    critical: 'border-red-200 bg-red-50 text-red-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
}

const hunkHeaderPattern = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/

function parseUnifiedPatch(patch: string): DiffLine[] {
    const trimmed = patch.trim()
    if (!trimmed) return []

    const lines = patch.split(/\r?\n/)
    const parsed: DiffLine[] = []
    let oldLine = 0
    let newLine = 0

    for (const rawLine of lines) {
        if (rawLine.startsWith('@@')) {
            const match = hunkHeaderPattern.exec(rawLine)
            if (match) {
                oldLine = Number.parseInt(match[1], 10)
                newLine = Number.parseInt(match[2], 10)
            }
            parsed.push({
                kind: 'hunk',
                content: rawLine,
            })
            continue
        }

        if (rawLine.startsWith('\\')) {
            parsed.push({
                kind: 'hunk',
                content: rawLine,
            })
            continue
        }

        if (rawLine.startsWith('+')) {
            parsed.push({
                kind: 'addition',
                newLine,
                content: rawLine.slice(1),
            })
            newLine += 1
            continue
        }

        if (rawLine.startsWith('-')) {
            parsed.push({
                kind: 'deletion',
                oldLine,
                content: rawLine.slice(1),
            })
            oldLine += 1
            continue
        }

        if (rawLine.startsWith(' ')) {
            parsed.push({
                kind: 'context',
                oldLine,
                newLine,
                content: rawLine.slice(1),
            })
            oldLine += 1
            newLine += 1
            continue
        }

        parsed.push({
            kind: 'context',
            oldLine: oldLine > 0 ? oldLine : undefined,
            newLine: newLine > 0 ? newLine : undefined,
            content: rawLine,
        })
        if (oldLine > 0) oldLine += 1
        if (newLine > 0) newLine += 1
    }

    return parsed
}

export default function DiffViewer({
    file,
    comments = [],
}: {
    file: ChangedFileItem
    comments?: ReviewComment[]
}) {
    const diffLines = useMemo(
        () => (file.patch ? parseUnifiedPatch(file.patch) : []),
        [file.patch],
    )

    const commentsByLine = useMemo(() => {
        const map = new Map<number, ReviewComment[]>()
        for (const comment of comments) {
            if (comment.file_path !== file.filename) continue
            const existing = map.get(comment.line_number) ?? []
            existing.push(comment)
            map.set(comment.line_number, existing)
        }
        return map
    }, [comments, file.filename])

    if (!file.patch || diffLines.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
                <FileQuestion aria-hidden="true" className="size-6 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                    Diff preview unavailable
                </p>
                <p className="max-w-md text-xs leading-5 text-slate-500">
                    GitHub did not include a text patch for this file (it may be a binary
                    file, an empty change, a rename without edits, or a diff that is too
                    large to inline).
                </p>
            </div>
        )
    }

    return (
        <div className="overflow-hidden rounded-b-xl border-t border-slate-200">
            <ol
                aria-label={`Diff for ${file.filename}`}
                className="overflow-x-auto py-2 font-mono text-xs leading-6"
            >
                {diffLines.map((line, index) => {
                    const lineComments =
                        line.newLine !== undefined && line.kind !== 'deletion'
                            ? commentsByLine.get(line.newLine)
                            : undefined

                    return (
                        <li
                            key={`${line.kind}-${line.oldLine ?? 'x'}-${line.newLine ?? 'x'}-${index}`}
                        >
                            <div
                                className={`grid min-w-max grid-cols-[2.5rem_2.5rem_1.5rem_minmax(24rem,1fr)] px-3 ${lineStyles[line.kind]}`}
                            >
                                <span className="select-none text-right text-slate-400">
                                    {line.oldLine ?? ''}
                                </span>
                                <span className="select-none text-right text-slate-400">
                                    {line.newLine ?? ''}
                                </span>
                                <span className="select-none text-center text-slate-500">
                                    {line.kind === 'addition'
                                        ? '+'
                                        : line.kind === 'deletion'
                                            ? '-'
                                            : line.kind === 'hunk'
                                                ? '·'
                                                : ' '}
                                </span>
                                <code className="whitespace-pre pr-4">
                                    {line.content || ' '}
                                </code>
                            </div>
                            {lineComments && lineComments.length > 0 && (
                                <div className="space-y-2 border-y border-slate-200 bg-white px-4 py-2.5 font-sans">
                                    {lineComments.map((item, commentIndex) => {
                                        const Icon =
                                            item.severity === 'info' ? Info : AlertTriangle
                                        return (
                                            <div
                                                key={`${item.file_path}-${item.line_number}-${commentIndex}`}
                                                className={`rounded-lg border px-3 py-2 text-xs ${inlineCommentStyles[item.severity]}`}
                                            >
                                                <div className="flex items-center gap-1.5 font-semibold">
                                                    <Icon
                                                        aria-hidden="true"
                                                        className="size-3.5 shrink-0"
                                                    />
                                                    <span>{item.title}</span>
                                                </div>
                                                <p className="mt-1 leading-5 opacity-90">
                                                    {item.comment}
                                                </p>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}
