'use client'

import { lazy, Suspense, useEffect, useState } from 'react'
import { Package } from 'lucide-react'

const AppShell = lazy(() => import('@/components/layout/app-shell').then(m => ({ default: m.AppShell })))

function LoadingScreen() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [appName, setAppName] = useState<string | null>(null)
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          if (data.logoUrl) setLogoUrl(data.logoUrl)
          if (data.appName) setAppName(data.appName)
        }
      })
      .catch(() => {})
  }, [])

  const displayName = appName || 'SIMPATIK'
  const showLogo = logoUrl && !imgError

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      <div className="text-center space-y-4">
        {showLogo ? (
          <img
            src={logoUrl}
            alt={displayName}
            className="w-16 h-16 rounded-2xl object-contain bg-white mx-auto animate-pulse"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-600 animate-pulse mx-auto">
            <Package className="w-8 h-8 text-white" />
          </div>
        )}
        <div className="space-y-2">
          <p className="text-lg font-semibold text-white">{displayName}</p>
          <p className="text-sm text-slate-400">Memuat halaman...</p>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AppShell />
    </Suspense>
  )
}