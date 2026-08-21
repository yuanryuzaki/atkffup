'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Search, FileDown, FileSpreadsheet, Printer, BarChart3,
} from 'lucide-react'
import { exportPDF, exportExcel, exportPrint, formatRupiah as formatRupiahUtil } from '@/lib/export-utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface StockReportItem {
  id: string
  code: string
  name: string
  categoryName: string
  unitName: string
  currentStock: number
  minStock: number
  unitPrice: number
  status: string
}

interface SelectOption {
  id: string
  label: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

function getStatusBadge(status: string) {
  switch (status) {
    case 'AMAN':
      return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">Aman</Badge>
    case 'MINIMUM':
      return <Badge variant="secondary" className="bg-amber-100 text-amber-700">Minimum</Badge>
    case 'KRITIS':
      return <Badge variant="secondary" className="bg-red-100 text-red-700">Kritis</Badge>
    case 'HABIS':
      return <Badge variant="secondary" className="bg-slate-100 text-slate-500">Habis</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function formatRupiah(val: number | undefined | null) {
  if (val == null || isNaN(val)) return 'Rp 0'
  return 'Rp ' + val.toLocaleString('id-ID')
}

function formatDate(val: unknown): string {
  try { return new Date(val as string).toLocaleDateString('id-ID') } catch { return String(val ?? '') }
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-10 w-full max-w-3xl" />
      <Card>
        <CardContent className="p-4">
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

export function ReportsStockPage() {
  const [data, setData] = useState<StockReportItem[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categories, setCategories] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('type', 'stock')
      if (categoryFilter) params.set('categoryId', categoryFilter)
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/reports?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(Array.isArray(json) ? json : (json.data ?? []))
    } catch {
      toast.error('Gagal memuat laporan stok')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, statusFilter])

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=categories')
      if (res.ok) setCategories((await res.json()) ?? [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchCategories() }, [fetchCategories])

  // ── Summary ────────────────────────────────────────────────────────

  const totals = data.reduce(
    (acc, item) => {
      acc.totalStock += item.currentStock ?? 0
      acc.totalValue += (item.currentStock ?? 0) * (item.unitPrice ?? 0)
      return acc
    },
    { totalStock: 0, totalValue: 0 },
  )

  const exportColumns = [
    { header: 'Kode', accessor: (row: any) => row.code ?? '', width: 24 },
    { header: 'Nama', accessor: (row: any) => row.name ?? '', width: 50 },
    { header: 'Kategori', accessor: (row: any) => row.categoryName ?? '' },
    { header: 'Satuan', accessor: (row: any) => row.unitName ?? '' },
    { header: 'Stok', accessor: (row: any) => row.currentStock ?? 0, width: 18 },
    { header: 'Min Stok', accessor: (row: any) => row.minStock ?? 0, width: 18 },
    { header: 'Harga Satuan', accessor: (row: any) => formatRupiahUtil(row.unitPrice), width: 32 },
    { header: 'Nilai Total', accessor: (row: any) => formatRupiahUtil((row.currentStock ?? 0) * (row.unitPrice ?? 0)), width: 32 },
    { header: 'Status', accessor: (row: any) => row.status ?? '', width: 18 },
  ]

  const exportConfig = {
    title: 'Laporan Stok Barang ATK',
    columns: exportColumns,
    data: data as unknown as Record<string, unknown>[],
    filename: 'laporan-stok',
    summaryRow: {
      'Kode': 'TOTAL',
      'Nama': '',
      'Kategori': '',
      'Satuan': '',
      'Stok': totals.totalStock,
      'Min Stok': '',
      'Harga Satuan': '',
      'Nilai Total': formatRupiahUtil(totals.totalValue),
      'Status': '',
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

  if (loading) return <StockReportSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Stok</h1>
        <p className="text-slate-500 text-sm mt-1">Laporan stok barang ATK saat ini</p>
      </motion.div>

      {/* Filters & Export */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-3">
              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-48">
                  <SelectValue placeholder="Semua Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  <SelectItem value="AMAN">Aman</SelectItem>
                  <SelectItem value="MINIMUM">Minimum</SelectItem>
                  <SelectItem value="KRITIS">Kritis</SelectItem>
                  <SelectItem value="HABIS">Habis</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2 lg:ml-auto">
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
                    <TableHead className="w-24">Kode</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead className="w-32">Kategori</TableHead>
                    <TableHead className="w-24">Satuan</TableHead>
                    <TableHead className="w-20 text-right">Stok</TableHead>
                    <TableHead className="w-20 text-right">Min Stok</TableHead>
                    <TableHead className="w-32 text-right">Harga Satuan</TableHead>
                    <TableHead className="w-36 text-right">Nilai Total</TableHead>
                    <TableHead className="w-24">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12 text-slate-400">
                        <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data stok</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => {
                      const totalValue = (item.currentStock ?? 0) * (item.unitPrice ?? 0)
                      return (
                        <TableRow key={item.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                          <TableCell className="font-medium text-slate-900">{item.name}</TableCell>
                          <TableCell className="text-slate-600">{item.categoryName ?? '-'}</TableCell>
                          <TableCell className="text-slate-600">{item.unitName ?? '-'}</TableCell>
                          <TableCell className="text-right font-semibold">{item.currentStock}</TableCell>
                          <TableCell className="text-right text-slate-500">{item.minStock}</TableCell>
                          <TableCell className="text-right text-slate-600">{formatRupiah(item.unitPrice)}</TableCell>
                          <TableCell className="text-right font-semibold">{formatRupiah(totalValue)}</TableCell>
                          <TableCell>{getStatusBadge(item.status)}</TableCell>
                        </TableRow>
                      )
                    })
                  )}
                  {/* Summary Row */}
                  {data.length > 0 && (
                    <TableRow className="bg-slate-100 font-bold">
                      <TableCell colSpan={4} className="text-slate-700">TOTAL</TableCell>
                      <TableCell className="text-right text-slate-900">{totals.totalStock.toLocaleString('id-ID')}</TableCell>
                      <TableCell />
                      <TableCell />
                      <TableCell className="text-right text-slate-900">{formatRupiah(totals.totalValue)}</TableCell>
                      <TableCell />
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
