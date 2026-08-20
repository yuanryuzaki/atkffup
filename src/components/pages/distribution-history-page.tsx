'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Search, Eye, History } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

interface DistributionListItem {
  id: string
  distributionNo: string
  date: string
  notes?: string
  request: {
    requestNo: string
    user: { name: string }
  }
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  details?: { id: string }[]
  _count?: { details: number }
}

interface DistributionDetail {
  id: string
  distributionNo: string
  date: string
  notes?: string
  request: {
    requestNo: string
    user: { name: string }
  }
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  details: {
    id: string
    item: { name: string; code: string; unit?: { name: string } }
    requestedQty: number
    approvedQty: number
    givenQty: number
  }[]
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function DistributionHistorySkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-10 w-36" />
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

export function DistributionHistoryPage() {
  const [data, setData] = useState<DistributionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [filterUnit, setFilterUnit] = useState('')
  const [workUnits, setWorkUnits] = useState<SelectOption[]>([])

  // View dialog
  const [viewOpen, setViewOpen] = useState(false)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewData, setViewData] = useState<DistributionDetail | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)
      const res = await fetch(`/api/distributions?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      let items: DistributionListItem[] = json.data ?? json

      // Client-side search & unit filter
      if (search) {
        const q = search.toLowerCase()
        items = items.filter(
          (d) =>
            d.distributionNo.toLowerCase().includes(q) ||
            d.request.requestNo.toLowerCase().includes(q) ||
            d.request.user.name.toLowerCase().includes(q) ||
            d.user.name.toLowerCase().includes(q)
        )
      }
      if (filterUnit) {
        items = items.filter((d) => d.workUnit.id === filterUnit)
      }

      setData(items)
    } catch {
      toast.error('Gagal memuat data riwayat distribusi')
    } finally {
      setLoading(false)
    }
  }, [search, dateFrom, dateTo, filterUnit])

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

  const openView = async (record: DistributionListItem) => {
    setViewData(null)
    setViewOpen(true)
    setViewLoading(true)
    try {
      const res = await fetch(`/api/distributions/${record.id}`)
      if (res.ok) {
        setViewData(await res.json())
      } else {
        toast.error('Gagal memuat detail distribusi')
      }
    } catch {
      toast.error('Gagal memuat detail distribusi')
    } finally {
      setViewLoading(false)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setDateFrom('')
    setDateTo('')
    setFilterUnit('')
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <DistributionHistorySkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Riwayat Distribusi</h1>
          <p className="text-slate-500 text-sm mt-1">Semua riwayat distribusi ATK yang telah dilakukan</p>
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
                  placeholder="Cari no distribusi, pemohon, petugas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Dari</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Sampai</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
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
              {(search || dateFrom || dateTo || filterUnit) && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="self-end whitespace-nowrap">
                  Reset Filter
                </Button>
              )}
            </div>

            {/* Table */}
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-44">No Distribusi</TableHead>
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Pemohon</TableHead>
                    <TableHead>Petugas</TableHead>
                    <TableHead className="w-28 text-center">Jumlah Item</TableHead>
                    <TableHead className="w-20 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-slate-400">
                        <History className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data riwayat distribusi</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((record) => {
                      const itemCount = record._count?.details ?? record.details?.length ?? 0
                      return (
                        <TableRow key={record.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-mono text-xs text-slate-600">{record.distributionNo}</TableCell>
                          <TableCell className="font-mono text-xs text-slate-600">{record.request.requestNo}</TableCell>
                          <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                          <TableCell className="text-slate-600">{record.workUnit.name}</TableCell>
                          <TableCell className="font-medium text-slate-900">{record.request.user.name}</TableCell>
                          <TableCell className="text-slate-600">{record.user.name}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                              {itemCount} item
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
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* View Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Distribusi {viewData?.distributionNo}</DialogTitle>
          </DialogHeader>
          {viewLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : viewData ? (
            <div className="space-y-4">
              {/* Distribution Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Distribusi</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.distributionNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">No Permintaan</p>
                  <p className="font-mono text-slate-600">{viewData.request.requestNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pemohon</p>
                  <p className="font-medium text-slate-900">{viewData.request.user.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Kerja</p>
                  <p className="font-medium text-slate-900">{viewData.workUnit.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Petugas</p>
                  <p className="font-medium text-slate-900">{viewData.user.name}</p>
                </div>
                {viewData.notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Catatan</p>
                    <p className="font-medium text-slate-900">{viewData.notes}</p>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Detail Barang</h4>
                <div className="max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-28 text-right">Diminta</TableHead>
                        <TableHead className="w-28 text-right">Disetujui</TableHead>
                        <TableHead className="w-28 text-right">Diberikan</TableHead>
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
                          </TableCell>
                          <TableCell className="text-right">{d.requestedQty}</TableCell>
                          <TableCell className="text-right">{d.approvedQty}</TableCell>
                          <TableCell className="text-right font-semibold">{d.givenQty}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
