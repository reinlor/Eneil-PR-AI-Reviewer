import { useState } from 'react'
import { GitPullRequest, PanelLeftClose, PanelLeftOpen } from 'lucide-react'

export default function Navbar() {
    const [isCollapsed, setIsCollapsed] = useState(false)

    return (
        <aside
            aria-label="Primary sidebar"
            className={`fixed inset-y-0 left-0 z-50 flex min-h-dvh flex-col border-r border-slate-200 bg-white text-slate-700 shadow-sm transition-[width] duration-300 ease-in-out motion-reduce:transition-none ${
                isCollapsed
                    ? 'w-16'
                    : 'w-[min(16rem,calc(100vw-3rem))] sm:w-60'
            }`}
        >
            <header className="flex h-16 items-center border-b border-slate-200 px-3">
                <div
                    className="flex min-w-0 flex-1 items-center gap-3"
                    aria-label="Eneil App"
                >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                        <GitPullRequest aria-hidden="true" className="size-5" />
                    </span>
                    <span
                        className={`overflow-hidden whitespace-nowrap text-sm font-semibold text-slate-950 transition-all duration-300 ${
                            isCollapsed
                                ? 'w-0 opacity-0'
                                : 'w-auto opacity-100'
                        }`}
                    >
                        Eneil App
                    </span>
                </div>
            </header>

            <nav id="primary-navigation" className="flex-1 p-3" aria-label="Main navigation">
                <ul>
                    <li>
                        <a
                            href="#review"
                            aria-current="page"
                            title={isCollapsed ? 'Review' : undefined}
                            className="flex h-11 items-center gap-3 rounded-lg bg-slate-100 px-3 font-medium text-slate-950 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                        >
                            <GitPullRequest
                                aria-hidden="true"
                                className="size-5 shrink-0"
                            />
                            <span
                                className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                                    isCollapsed
                                        ? 'w-0 opacity-0'
                                        : 'w-auto opacity-100'
                                }`}
                            >
                                Review
                            </span>
                        </a>
                    </li>
                </ul>
            </nav>

            <footer className="border-t border-slate-200 p-3">
                <button
                    type="button"
                    onClick={() => setIsCollapsed((current) => !current)}
                    aria-controls="primary-navigation"
                    aria-expanded={!isCollapsed}
                    aria-label={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
                    title={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
                    className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-slate-600 transition-colors 
                    hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 
                    focus-visible:ring-slate-950 focus-visible:ring-offset-2 cursor-pointer"
                >
                    {isCollapsed ? (
                        <PanelLeftOpen aria-hidden="true" className="size-5 shrink-0" />
                    ) : (
                        <PanelLeftClose aria-hidden="true" className="size-5 shrink-0" />
                    )}
                    <span
                        className={`overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-300 c ${
                            isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
                        }`}
                    >
                        Minimize
                    </span>
                </button>
            </footer>
        </aside>
    )
}