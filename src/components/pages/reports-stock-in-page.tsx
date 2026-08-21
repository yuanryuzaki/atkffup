'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Search, FileDown, FileSpreadsheet, Printer, PackagePlus, CalendarDays,
} from 'lucide-react'
import { exportPDF, exportExcel, exportPrint, formatRupiah as formatRupiahUtil } from '@/lib/export-utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface StockInReport {
  id: string
  code: string
  date: string
  supplierName: string
  invoiceNumber: string
  itemCount: number
  totalValue: number
  userName: string
}

interface SelectOption {
  id: string
  label: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

function formatRupiah(val: number | undefined | null) {
  if (val == null) return '-'
  return 'Rp ' + val.toLocaleString('id-ID')
}

function formatDate(val: unknown): string {
  try { return new Date(val as string).toLocaleDateString('id-ID') } catch { return String(val ?? '') }
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockInReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-44" />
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

export function ReportsStockInPage() {
  const [data, setData] = useState<StockInReport[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('')
  const [search, setSearch] = useState('')
  const [suppliers, setSuppliers] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('type', 'stock-in')
      if (dateFrom) params.set('dateFrom', dateFrom)
      if (dateTo) params.set('dateTo', dateTo)
      if (supplierFilter) params.set('supplierId', supplierFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/reports?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(Array.isArray(json) ? json : json.data ?? [])
    } catch {
      toast.error('Gagal memuat laporan barang masuk')
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo, supplierFilter, search])

  const fetchSuppliers = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=suppliers')
      if (res.ok) setSuppliers((await res.json()) ?? [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchSuppliers() }, [fetchSuppliers])

  // ── Summary ────────────────────────────────────────────────────────

  const totals = data.reduce(
    (acc, item) => {
      acc.totalItems += item.itemCount
      acc.totalValue += item.totalValue
      return acc
    },
    { totalItems: 0, totalValue: 0 },
  )

  const exportColumns = [
    { header: 'No Transaksi', accessor: (row: any) => row.code ?? '' },
    { header: 'Tanggal', accessor: (row: any) => formatDate(row.date), width: 28 },
    { header: 'Supplier', accessor: (row: any) => row.supplierName ?? '' },
    { header: 'Invoice', accessor: (row: any) => row.invoiceNumber ?? '' },
    { header: 'Jumlah Item', accessor: (row: any) => row.itemCount ?? 0, width: 24 },
    { header: 'Total Nilai', accessor: (row: any) => formatRupiahUtil(row.totalValue), width: 32 },
    { header: 'Petugas', accessor: (row: any) => row.userName ?? '' },
  ]

  const exportConfig = {
    title: 'Laporan Barang Masuk',
    columns: exportColumns,
    data: data as unknown as Record<string, unknown>[],
    filename: 'laporan-barang-masuk',
    summaryRow: {
      'No Transaksi': 'TOTAL',
      'Tanggal': '',
      'Supplier': '',
      'Invoice': '',
      'Jumlah Item': totals.totalItems,
      'Total Nilai': formatRupiahUtil(totals.totalValue),
      'Petugas': '',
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

  if (loading) return <StockInReportSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Barang Masuk</h1>
        <p className="text-slate-500 text-sm mt-1">Laporan penerimaan barang ATK dari supplier</p>
      </motion.div>

      {/* Filters & Export */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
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
              <Select value={supplierFilter} onValueChange={(v) => setSupplierFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full lg:w-48">
                  <SelectValue placeholder="Semua Supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Supplier</SelectItem>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari no transaksi..."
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
                    <TableHead className="w-36">No Transaksi</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="w-40">Supplier</TableHead>
                    <TableHead className="w-36">Invoice</TableHead>
                    <TableHead className="w-24 text-right">Jumlah Item</TableHead>
                    <TableHead className="w-36 text-right">Total Nilai</TableHead>
                    <TableHead className="w-32">Petugas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                        <PackagePlus className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data barang masuk</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => (
                      <TableRow key={item.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                        <TableCell className="text-slate-600">
                          {item.date ? format(new Date(item.date), 'dd/MM/yyyy') : '-'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-900">{item.supplierName ?? '-'}</TableCell>
                        <TableCell className="text-slate-600">{item.invoiceNumber ?? '-'}</TableCell>
                        <TableCell className="text-right font-semibold">{item.itemCount}</TableCell>
                        <TableCell className="text-right font-semibold">{formatRupiah(item.totalValue)}</TableCell>
                        <TableCell className="text-slate-600">{item.userName ?? '-'}</TableCell>
                      </TableRow>
                    ))
                  )}
                  {/* Summary Row */}
                  {data.length > 0 && (
                    <TableRow className="bg-slate-100 font-bold">
                      <TableCell colSpan={4} className="text-slate-700">TOTAL</TableCell>
                      <TableCell className="text-right text-slate-900">{totals.totalItems.toLocaleString('id-ID')}</TableCell>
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
