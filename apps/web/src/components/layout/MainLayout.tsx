import { useState, type ReactNode } from 'react'
import Navbar from '@/components/layout/Navbar'

type MainLayoutProps = {
    children: ReactNode
}

export default function MainLayout({ children }: MainLayoutProps) {
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

    return (
        <div className="min-h-screen">
            <Navbar
                isCollapsed={isSidebarCollapsed}
                onCollapsedChange={setIsSidebarCollapsed}
            />
            <div
                className={`min-h-screen transition-[margin] duration-300 ease-in-out motion-reduce:transition-none ${
                    isSidebarCollapsed ? 'sm:ml-16' : 'sm:ml-60'
                }`}
            >
                {children}
            </div>
        </div>
    )
}
