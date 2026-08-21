'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  FileText, CheckCircle, AlertTriangle, AlertOctagon, XCircle, Bell,
  CheckCheck, BellOff,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/store'
import type { PageKey } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

interface Notification {
  id: string
  title: string
  message: string
  type: string
  isRead: boolean
  page?: string
  createdAt: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

const TYPE_ICONS: Record<string, React.ElementType> = {
  REQUEST: FileText,
  APPROVAL: CheckCircle,
  STOCK_WARNING: AlertTriangle,
  STOCK_CRITICAL: AlertOctagon,
  STOCK_EMPTY: XCircle,
  INFO: Bell,
}

const TYPE_COLORS: Record<string, string> = {
  REQUEST: 'bg-blue-100 text-blue-600',
  APPROVAL: 'bg-emerald-100 text-emerald-600',
  STOCK_WARNING: 'bg-amber-100 text-amber-600',
  STOCK_CRITICAL: 'bg-red-100 text-red-600',
  STOCK_EMPTY: 'bg-red-100 text-red-600',
  INFO: 'bg-slate-100 text-slate-600',
}

const TYPE_PAGE: Record<string, PageKey> = {
  REQUEST: 'approvals',
  APPROVAL: 'requests',
  STOCK_WARNING: 'stock',
  STOCK_CRITICAL: 'stock',
  STOCK_EMPTY: 'stock',
  INFO: 'dashboard',
}

function timeAgo(dateStr: string) {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: idLocale })
  } catch {
    return dateStr
  }
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function NotificationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-9 w-48" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function NotificationsPage() {
  const [data, setData] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)
  const user = useAppStore((s) => s.user)
  const setCurrentPage = useAppStore((s) => s.setCurrentPage)
  const setUnreadCount = useAppStore((s) => s.setUnreadCount)

  const fetchData = useCallback(async () => {
    if (!user?.id) { setLoading(false); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      const items = json.data ?? json
      setData(Array.isArray(items) ? items : [])
      // Update unread count
      if (json.unreadCount !== undefined) setUnreadCount(json.unreadCount)
    } catch {
      toast.error('Gagal memuat notifikasi')
    } finally {
      setLoading(false)
    }
  }, [user?.id, setUnreadCount])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Mark as Read ────────────────────────────────────────────────

  const markAsRead = async (notif: Notification) => {
    if (notif.isRead) {
      // Already read, just navigate
      const page = TYPE_PAGE[notif.type] ?? 'dashboard'
      setCurrentPage(page)
      return
    }
    try {
      const res = await fetch(`/api/notifications?userId=${user?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: notif.id }),
      })
      if (res.ok) {
        setData((prev) => prev.map((n) => n.id === notif.id ? { ...n, isRead: true } : n))
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
    } catch {
      // silent — still navigate
    }
    const page = TYPE_PAGE[notif.type] ?? 'dashboard'
    setCurrentPage(page)
  }

  const markAllAsRead = async () => {
    setMarkingAll(true)
    try {
      const res = await fetch(`/api/notifications?userId=${user?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true }),
      })
      if (res.ok) {
        setData((prev) => prev.map((n) => ({ ...n, isRead: true })))
        setUnreadCount(0)
        toast.success('Semua notifikasi telah ditandai dibaca')
      }
    } catch {
      toast.error('Gagal menandai semua notifikasi')
    } finally {
      setMarkingAll(false)
    }
  }

  const unreadCount = data.filter((n) => !n.isRead).length

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <NotificationsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifikasi</h1>
            <p className="text-slate-500 text-sm mt-1">
              {unreadCount > 0
                ? `Ada ${unreadCount} notifikasi belum dibaca`
                : 'Semua notifikasi telah dibaca'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" onClick={markAllAsRead} disabled={markingAll}>
              <CheckCheck className="w-4 h-4 mr-2" />
              {markingAll ? 'Menandai...' : 'Tandai Semua Dibaca'}
            </Button>
          )}
        </div>
      </motion.div>

      {/* Notification List */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }} className="space-y-2">
        {data.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center text-slate-400">
              <BellOff className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-lg font-medium">Tidak ada notifikasi</p>
              <p className="text-sm mt-1">Semua pemberitahuan akan muncul di sini</p>
            </CardContent>
          </Card>
        ) : (
          data.map((notif) => {
            const Icon = TYPE_ICONS[notif.type] ?? Bell
            const iconColor = TYPE_COLORS[notif.type] ?? 'bg-slate-100 text-slate-600'
            return (
              <Card
                key={notif.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  !notif.isRead
                    ? 'border-l-4 border-l-slate-800 bg-slate-50/50'
                    : 'border-l-4 border-l-transparent'
                }`}
                onClick={() => markAsRead(notif)}
              >
                <CardContent className="p-4 flex items-start gap-4">
                  <div className={`p-2.5 rounded-lg shrink-0 ${iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className={`text-sm font-semibold truncate ${
                        notif.isRead ? 'text-slate-600' : 'text-slate-900'
                      }`}>
                        {notif.title}
                      </h3>
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-slate-800 shrink-0" />
                      )}
                    </div>
                    <p className={`text-sm leading-relaxed ${
                      notif.isRead ? 'text-slate-400' : 'text-slate-600'
                    }`}>
                      {notif.message}
                    </p>
                    <p className="text-xs text-slate-400 mt-1.5">
                      {timeAgo(notif.createdAt)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </motion.div>
    </div>
  )
}
