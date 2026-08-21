'use client'

import dynamic from 'next/dynamic'

const AppShell = dynamic(
  () => import('@/components/layout/app-shell').then(m => ({ default: m.AppShell })),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-600 animate-pulse">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <p className="text-sm text-muted-foreground">Memuat SIMPATIK...</p>
        </div>
      </div>
    ),
  }
)

export default function Home() {
  return <AppShell />
}
