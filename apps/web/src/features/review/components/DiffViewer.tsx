import type { ChangedFile } from "../types"

export default function DiffViewer({ file }: { file: ChangedFile }) {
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