'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Search, Eye, FileText, Clock } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

// ── Types ────────────────────────────────────────────────────────────────

interface SelectOption {
  id: string
  label: string
}

interface RequestListItem {
  id: string
  requestNo: string
  date: string
  purpose?: string
  status: string
  notes?: string
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  _count?: { details: number }
}

interface RequestDetail {
  id: string
  requestNo: string
  date: string
  purpose?: string
  status: string
  notes?: string
  user: { id: string; name: string; email: string }
  workUnit: { id: string; name: string }
  details: {
    id: string
    quantity: number
    approvedQty: number
    notes?: string
    item: { id: string; name: string; code: string; category?: { name: string }; unit?: { name: string } }
  }[]
  approvals?: {
    id: string
    status: string
    notes?: string
    createdAt: string
    user: { id: string; name: string }
  }[]
}

// ── Constants ────────────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  DIAJUKAN: 'bg-blue-100 text-blue-700',
  DIPROSES: 'bg-amber-100 text-amber-700',
  DISETUJUI: 'bg-emerald-100 text-emerald-700',
  DITOLAK: 'bg-red-100 text-red-700',
  SELESAI: 'bg-green-100 text-green-700',
  SEBAGIAN_DIPENUHI: 'bg-orange-100 text-orange-700',
  DRAFT: 'bg-slate-100 text-slate-600',
  DIBATALKAN: 'bg-slate-200 text-slate-500',
}

const statusLabels: Record<string, string> = {
  DIAJUKAN: 'Diajukan',
  DIPROSES: 'Diproses',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
  SELESAI: 'Selesai',
  SEBAGIAN_DIPENUHI: 'Sebagian Dipenuhi',
  DRAFT: 'Draft',
  DIBATALKAN: 'Dibatalkan',
}

const statusOptions = [
  'DRAFT', 'DIAJUKAN', 'DIPROSES', 'DISETUJUI', 'DITOLAK', 'SEBAGIAN_DIPENUHI', 'SELESAI', 'DIBATALKAN',
]

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function RequestsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-10 w-44" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function RequestsPage() {
  const [data, setData] = useState<RequestListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterUnit, setFilterUnit] = useState('')
  const [workUnits, setWorkUnits] = useState<SelectOption[]>([])

  // View dialog
  const [viewOpen, setViewOpen] = useState(false)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewData, setViewData] = useState<RequestDetail | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filterStatus) params.set('status', filterStatus)
      if (filterUnit) params.set('workUnitId', filterUnit)
      const res = await fetch(`/api/requests?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data permintaan')
    } finally {
      setLoading(false)
    }
  }, [search, filterStatus, filterUnit])

  const fetchWorkUnits = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=workunits')
      if (res.ok) setWorkUnits(await res.json())
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchWorkUnits() }, [fetchWorkUnits])

  // ── View Detail ───────────────────────────────────────────────────

  const openView = async (record: RequestListItem) => {
    setViewData(null)
    setViewOpen(true)
    setViewLoading(true)
    try {
      const res = await fetch(`/api/requests/${record.id}`)
      if (res.ok) {
        setViewData(await res.json())
      } else {
        toast.error('Gagal memuat detail permintaan')
      }
    } catch {
      toast.error('Gagal memuat detail permintaan')
    } finally {
      setViewLoading(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <RequestsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Permintaan ATK</h1>
          <p className="text-slate-500 text-sm mt-1">Semua permintaan alat tulis kantor</p>
        </div>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari no permintaan, pemohon..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v === '__all__' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Semua</SelectItem>
                  {statusOptions.map((s) => (
                    <SelectItem key={s} value={s}>{statusLabels[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterUnit} onValueChange={(v) => setFilterUnit(v === '__all__' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Semua Unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Semua Unit</SelectItem>
                  {workUnits.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead>Pemohon</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead className="min-w-48">Keperluan</TableHead>
                    <TableHead className="w-40">Status</TableHead>
                    <TableHead className="w-20 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                        <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data permintaan</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((record) => (
                      <TableRow key={record.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{record.requestNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-medium text-slate-900">{record.user?.name ?? '-'}</TableCell>
                        <TableCell className="text-slate-600">{record.workUnit?.name ?? '-'}</TableCell>
                        <TableCell className="text-slate-600 max-w-64 truncate">{record.purpose || '-'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={statusColors[record.status] || ''}>
                            {statusLabels[record.status] || record.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openView(record)}>
                              <Eye className="w-4 h-4 text-slate-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* View Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Permintaan {viewData?.requestNo}</DialogTitle>
          </DialogHeader>
          {viewLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : viewData ? (
            <div className="space-y-4">
              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Permintaan</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.requestNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pemohon</p>
                  <p className="font-medium text-slate-900">{viewData.user?.name ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Kerja</p>
                  <p className="font-medium text-slate-900">{viewData.workUnit?.name ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge variant="secondary" className={statusColors[viewData.status] || ''}>
                    {statusLabels[viewData.status] || viewData.status}
                  </Badge>
                </div>
                {viewData.purpose && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Keperluan</p>
                    <p className="font-medium text-slate-900">{viewData.purpose}</p>
                  </div>
                )}
                {viewData.notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Catatan</p>
                    <p className="font-medium text-slate-900">{viewData.notes}</p>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Daftar Barang</h4>
                <div className="max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-24 text-right">Jumlah</TableHead>
                        <TableHead className="w-28 text-right">Disetujui</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewData.details.map((d, idx) => (
                        <TableRow key={d.id}>
                          <TableCell className="text-slate-500">{idx + 1}</TableCell>
                          <TableCell className="font-medium">
                            <span className="font-mono text-xs text-slate-500">{d.item.code}</span>
                            {' — '}
                            {d.item.name}
                            {d.item.unit && <span className="text-xs text-slate-400 ml-1">({d.item.unit.name})</span>}
                          </TableCell>
                          <TableCell className="text-right">{d.quantity}</TableCell>
                          <TableCell className="text-right font-semibold">{d.approvedQty || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Approval History */}
              {viewData.approvals && viewData.approvals.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Riwayat Persetujuan
                  </h4>
                  <div className="space-y-2">
                    {viewData.approvals.map((a) => (
                      <div key={a.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg text-sm">
                        <Badge variant="secondary" className={a.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                          {a.status === 'APPROVED' ? 'Disetujui' : 'Ditolak'}
                        </Badge>
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{a.user.name}</p>
                          <p className="text-xs text-slate-500">{format(new Date(a.createdAt), 'dd MMMM yyyy HH:mm')}</p>
                          {a.notes && <p className="text-slate-600 mt-0.5">{a.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
