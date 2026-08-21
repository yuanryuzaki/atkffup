'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Search, FileDown, FileSpreadsheet, Printer, FileText,
} from 'lucide-react'
import { exportPDF, exportExcel, exportPrint } from '@/lib/export-utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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

interface RequestReport {
  id: string
  code: string
  date: string
  applicantName: string
  workUnitName: string
  status: string
  itemCount: number
  purpose: string
}

interface SelectOption {
  id: string
  label: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

function getStatusBadge(status: string) {
  switch (status) {
    case 'DIAJUKAN':
      return <Badge variant="secondary" className="bg-amber-100 text-amber-700">Diajukan</Badge>
    case 'DISETUJUI':
      return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">Disetujui</Badge>
    case 'DITOLAK':
      return <Badge variant="secondary" className="bg-red-100 text-red-700">Ditolak</Badge>
    case 'DIBATALKAN':
      return <Badge variant="secondary" className="bg-slate-100 text-slate-500">Dibatalkan</Badge>
    case 'SELESAI':
      return <Badge variant="secondary" className="bg-sky-100 text-sky-700">Selesai</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function formatDate(val: unknown): string {
  try { return new Date(val as string).toLocaleDateString('id-ID') } catch { return String(val ?? '') }
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function RequestsReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 flex-1" />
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

export function ReportsRequestsPage() {
  const [data, setData] = useState<RequestReport[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [workunits, setWorkunits] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('type', 'requests')
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)
      if (unitFilter) params.set('workUnitId', unitFilter)
      if (statusFilter) params.set('status', statusFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/reports?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(Array.isArray(json) ? json : (json.data ?? []))
    } catch {
      toast.error('Gagal memuat laporan permintaan')
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo, unitFilter, statusFilter, search])

  const fetchWorkunits = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=workunits')
      if (res.ok) setWorkunits((await res.json()) ?? [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchWorkunits() }, [fetchWorkunits])

  // ── Summary by status ────────────────────────────────────────────

  const statusSummary = data.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const totalItems = data.reduce((acc, item) => acc + (item.itemCount ?? 0), 0)

  const exportColumns = [
    { header: 'No Permintaan', accessor: (row: any) => row.code ?? '' },
    { header: 'Tanggal', accessor: (row: any) => formatDate(row.date), width: 28 },
    { header: 'Pemohon', accessor: (row: any) => row.applicantName ?? '' },
    { header: 'Unit', accessor: (row: any) => row.workUnitName ?? '' },
    { header: 'Status', accessor: (row: any) => row.status ?? '', width: 24 },
    { header: 'Jumlah Item', accessor: (row: any) => row.itemCount ?? 0, width: 24 },
  ]

  const exportConfig = {
    title: 'Laporan Permintaan',
    columns: exportColumns,
    data: data as unknown as Record<string, unknown>[],
    filename: 'laporan-permintaan',
    summaryRow: {
      'No Permintaan': 'TOTAL',
      'Tanggal': '',
      'Pemohon': '',
      'Unit': '',
      'Status': '',
      'Jumlah Item': totalItems,
    } as Record<string, string | number>,
  }

  const handleExportPDF = () => {
    if (data.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportPDF(exportConfig)
  }
  const handleExportExcel = () => {
    if (data.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportExcel(exportConfig)
  }
  const handleExportPrint = () => {
    if (data.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportPrint(exportConfig)
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <RequestsReportSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Permintaan</h1>
        <p className="text-slate-500 text-sm mt-1">Laporan permintaan barang ATK dari unit kerja</p>
      </motion.div>

      {/* Summary Cards */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }} className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="border-l-4 border-l-slate-400">
          <CardContent className="p-3 flex items-center gap-3">
            <div>
              <p className="text-xl font-bold text-slate-900">{data.length}</p>
              <p className="text-xs text-slate-500">Total Permintaan</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-400">
          <CardContent className="p-3 flex items-center gap-3">
            <div>
              <p className="text-xl font-bold text-amber-700">{statusSummary['DIAJUKAN'] ?? 0}</p>
              <p className="text-xs text-slate-500">Diajukan</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-400">
          <CardContent className="p-3 flex items-center gap-3">
            <div>
              <p className="text-xl font-bold text-emerald-700">{statusSummary['DISETUJUI'] ?? 0}</p>
              <p className="text-xs text-slate-500">Disetujui</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-400">
          <CardContent className="p-3 flex items-center gap-3">
            <div>
              <p className="text-xl font-bold text-red-700">{statusSummary['DITOLAK'] ?? 0}</p>
              <p className="text-xs text-slate-500">Ditolak</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-sky-400">
          <CardContent className="p-3 flex items-center gap-3">
            <div>
              <p className="text-xl font-bold text-sky-700">{statusSummary['SELESAI'] ?? 0}</p>
              <p className="text-xs text-slate-500">Selesai</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Filters & Export */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.08 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-3 flex-wrap">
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
              <Select value={unitFilter} onValueChange={(v) => setUnitFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-48">
                  <SelectValue placeholder="Semua Unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Unit</SelectItem>
                  {workunits.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  <SelectItem value="DIAJUKAN">Diajukan</SelectItem>
                  <SelectItem value="DISETUJUI">Disetujui</SelectItem>
                  <SelectItem value="DITOLAK">Ditolak</SelectItem>
                  <SelectItem value="DIBATALKAN">Dibatalkan</SelectItem>
                  <SelectItem value="SELESAI">Selesai</SelectItem>
                </SelectContent>
              </Select>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari no permintaan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExportPDF}>
                  <FileDown className="w-4 h-4 mr-1.5" />PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportExcel}>
                  <FileSpreadsheet className="w-4 h-4 mr-1.5" />Excel
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportPrint}>
                  <Printer className="w-4 h-4 mr-1.5" />Print
                </Button>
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
                    <TableHead className="w-44">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="w-40">Pemohon</TableHead>
                    <TableHead className="w-40">Unit</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                    <TableHead className="w-28 text-right">Jumlah Item</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                        <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data permintaan</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => (
                      <TableRow key={item.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                        <TableCell className="text-slate-600">
                          {item.date ? format(new Date(item.date), 'dd/MM/yyyy') : '-'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-900">{item.applicantName ?? '-'}</TableCell>
                        <TableCell className="text-slate-600">{item.workUnitName ?? '-'}</TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                        <TableCell className="text-right font-semibold">{item.itemCount}</TableCell>
                      </TableRow>
                    ))
                  )}
                  {/* Summary Row */}
                  {data.length > 0 && (
                    <TableRow className="bg-slate-100 font-bold">
                      <TableCell colSpan={5} className="text-slate-700">TOTAL</TableCell>
                      <TableCell className="text-right text-slate-900">{totalItems.toLocaleString('id-ID')}</TableCell>
                    </TableRow>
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
