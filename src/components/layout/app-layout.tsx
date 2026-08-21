'use client'

import { Sidebar } from './sidebar'
import { Header } from './header'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { appSettings } = useAppStore()

  const appName = appSettings?.appName || 'SIMPATIK'
  const version = appSettings?.version
  const developer = appSettings?.developer

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <div className="flex flex-1">
        <Sidebar />
        <div className={cn('flex-1 flex flex-col min-w-0 transition-all duration-300')}>
          <Header />
          <main className="flex-1 p-4 lg:p-6">{children}</main>
          <footer className="border-t bg-white px-6 py-3 mt-auto">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <p>&copy; {new Date().getFullYear()} {appName}{developer ? ` — ${developer}` : ''}</p>
              {version && <p className="hidden sm:block">v{version}</p>}
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
