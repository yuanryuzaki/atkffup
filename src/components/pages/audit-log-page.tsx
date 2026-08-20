'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Search, ScrollText,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface AuditLog {
  id: string
  timestamp: string
  userName: string
  activity: string
  module: string
  ipAddress: string
  userAgent: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

const MODULES = [
  { value: 'Auth', label: 'Auth' },
  { value: 'Item', label: 'Item' },
  { value: 'Category', label: 'Category' },
  { value: 'StockIn', label: 'StockIn' },
  { value: 'Request', label: 'Request' },
  { value: 'Approval', label: 'Approval' },
  { value: 'Distribution', label: 'Distribution' },
  { value: 'StockOpname', label: 'StockOpname' },
  { value: 'User', label: 'User' },
]

function getModuleBadge(mod: string) {
  const colors: Record<string, string> = {
    Auth: 'bg-violet-100 text-violet-700',
    Item: 'bg-emerald-100 text-emerald-700',
    Category: 'bg-sky-100 text-sky-700',
    StockIn: 'bg-teal-100 text-teal-700',
    Request: 'bg-amber-100 text-amber-700',
    Approval: 'bg-emerald-100 text-emerald-700',
    Distribution: 'bg-orange-100 text-orange-700',
    StockOpname: 'bg-pink-100 text-pink-700',
    User: 'bg-slate-100 text-slate-700',
  }
  return (
    <Badge variant="secondary" className={colors[mod] ?? 'bg-slate-100 text-slate-600'}>
      {mod}
    </Badge>
  )
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function AuditLogSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 flex-1" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function AuditLogPage() {
  const [data, setData] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [moduleFilter, setModuleFilter] = useState('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (moduleFilter) params.set('module', moduleFilter)
      if (search) params.set('search', search)
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)
      const res = await fetch(`/api/audit-logs?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat audit log')
    } finally {
      setLoading(false)
    }
  }, [moduleFilter, search, dateFrom, dateTo])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <AuditLogSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Audit Log</h1>
        <p className="text-slate-500 text-sm mt-1">Riwayat aktivitas pengguna dalam sistem</p>
      </motion.div>

      {/* Filters */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-3 flex-wrap">
              <Select value={moduleFilter} onValueChange={(v) => setModuleFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="Semua Modul" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Modul</SelectItem>
                  {MODULES.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Label className="text-sm text-slate-500 whitespace-nowrap">Dari</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-sm text-slate-500 whitespace-nowrap">Sampai</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari aktivitas atau user..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Table */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card>
          <CardContent className="p-4">
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-44">Waktu</TableHead>
                    <TableHead className="w-40">User</TableHead>
                    <TableHead>Aktivitas</TableHead>
                    <TableHead className="w-32">Modul</TableHead>
                    <TableHead className="w-36">IP Address</TableHead>
                    <TableHead className="w-48">User Agent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                        <ScrollText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data audit log</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((log) => (
                      <TableRow key={log.id} className="hover:bg-slate-50/50">
                        <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                          {log.timestamp ? format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm:ss') : '-'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-900 whitespace-nowrap">{log.userName ?? '-'}</TableCell>
                        <TableCell className="text-slate-600 max-w-xs truncate">{log.activity}</TableCell>
                        <TableCell>{getModuleBadge(log.module)}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-500">{log.ipAddress ?? '-'}</TableCell>
                        <TableCell className="text-xs text-slate-400 max-w-xs truncate">{log.userAgent ?? '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
