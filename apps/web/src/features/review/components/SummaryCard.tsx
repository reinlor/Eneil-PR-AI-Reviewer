export default function SummaryCard({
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