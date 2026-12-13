import { useState } from 'react'
import { GitPullRequest, Menu, PanelLeftClose, X } from 'lucide-react'

type NavbarProps = {
    isCollapsed: boolean
    onCollapsedChange: (isCollapsed: boolean) => void
}

export default function Navbar({
    isCollapsed,
    onCollapsedChange,
}: NavbarProps) {
    const [isMobileOpen, setIsMobileOpen] = useState(false)

    return (
        <>
            <button
                type="button"
                onClick={() => setIsMobileOpen(true)}
                aria-controls="mobile-sidebar"
                aria-expanded={isMobileOpen}
                aria-label="Open navigation"
                className="fixed left-4 top-4 z-40 flex size-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 shadow-lg transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 sm:hidden"
            >
                <Menu aria-hidden="true" className="size-5" />
            </button>

            <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setIsMobileOpen(false)}
                className={`fixed inset-0 z-40 bg-slate-950/30 transition-opacity duration-300 sm:hidden ${
                    isMobileOpen
                        ? 'pointer-events-auto opacity-100'
                        : 'pointer-events-none opacity-0'
                }`}
            />

            <aside
                id="mobile-sidebar"
                aria-label="Primary sidebar"
                className={`fixed inset-y-0 left-0 z-50 flex min-h-dvh flex-col border-r border-slate-200 bg-white text-slate-700 shadow-xl transition-[transform,width] duration-300 ease-in-out motion-reduce:transition-none sm:shadow-sm ${
                    isMobileOpen ? 'translate-x-0' : '-translate-x-full'
                } sm:translate-x-0 ${
                    isCollapsed ? 'sm:w-16' : 'sm:w-60'
                } w-[min(16rem,calc(100vw-3rem))]`}
            >
                <header className="flex h-16 items-center border-b border-slate-200 px-3">
                    <div
                        className="flex min-w-0 flex-1 items-center gap-3"
                        aria-label="Eneil App"
                    >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white sm:hidden">
                            <GitPullRequest aria-hidden="true" className="size-5" />
                        </span>
                        {isCollapsed ? (
                            <button
                                type="button"
                                onClick={() => onCollapsedChange(false)}
                                aria-controls="primary-navigation"
                                aria-expanded={false}
                                aria-label="Expand sidebar"
                                title="Expand sidebar"
                                className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 sm:flex"
                            >
                                <GitPullRequest aria-hidden="true" className="size-5" />
                            </button>
                        ) : (
                            <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white sm:flex">
                                <GitPullRequest aria-hidden="true" className="size-5" />
                            </span>
                        )}
                        <span
                            className={`overflow-hidden whitespace-nowrap text-sm font-semibold text-slate-950 transition-all duration-300 ${
                                isCollapsed
                                    ? 'w-auto opacity-100 sm:w-0 sm:opacity-0'
                                    : 'w-auto opacity-100'
                            }`}
                        >
                            Eneil App
                        </span>
                    </div>
                    {!isCollapsed && (
                        <button
                            type="button"
                            onClick={() => onCollapsedChange(true)}
                            aria-controls="primary-navigation"
                            aria-expanded
                            aria-label="Minimize sidebar"
                            title="Minimize sidebar"
                            className="hidden size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:flex"
                        >
                            <PanelLeftClose aria-hidden="true" className="size-5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsMobileOpen(false)}
                        aria-label="Close navigation"
                        className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 sm:hidden"
                    >
                        <X aria-hidden="true" className="size-5" />
                    </button>
                </header>

                <nav id="primary-navigation" className="flex-1 p-3" aria-label="Main navigation">
                    <ul>
                        <li>
                            <a
                                href="#review"
                                aria-current="page"
                                onClick={() => setIsMobileOpen(false)}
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
                                            ? 'sm:w-0 sm:opacity-0'
                                            : 'w-auto opacity-100'
                                    }`}
                                >
                                    Review
                                </span>
                            </a>
                        </li>
                    </ul>
                </nav>
            </aside>
        </>
    )
}