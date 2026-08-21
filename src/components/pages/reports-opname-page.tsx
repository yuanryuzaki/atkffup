'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  FileDown, FileSpreadsheet, Printer, ClipboardCheck,
} from 'lucide-react'
import { exportPDF, exportExcel, exportPrint } from '@/lib/export-utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

// ── Types ────────────────────────────────────────────────────────────────

interface OpnameReport {
  id: string
  code: string
  date: string
  userName: string
  itemCount: number
  totalDifference: number
  status: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

function getStatusBadge(status: string) {
  switch (status) {
    case 'DRAFT':
      return <Badge variant="secondary" className="bg-amber-100 text-amber-700">Draft</Badge>
    case 'APPROVED':
      return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">Disetujui</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

function formatDate(val: unknown): string {
  try { return new Date(val as string).toLocaleDateString('id-ID') } catch { return String(val ?? '') }
}

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function OpnameReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-10 w-full max-w-2xl" />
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

export function ReportsOpnamePage() {
  const [data, setData] = useState<OpnameReport[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/reports?type=opname')
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(Array.isArray(json) ? json : (json.data ?? []))
    } catch {
      toast.error('Gagal memuat laporan stock opname')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Summary ────────────────────────────────────────────────────────

  const totals = data.reduce(
    (acc, item) => {
      acc.totalItems += item.itemCount ?? 0
      acc.totalDifference += item.totalDifference ?? 0
      return acc
    },
    { totalItems: 0, totalDifference: 0 },
  )

  const exportColumns = [
    { header: 'No Opname', accessor: (row: any) => row.code ?? '' },
    { header: 'Tanggal', accessor: (row: any) => formatDate(row.date), width: 28 },
    { header: 'Petugas', accessor: (row: any) => row.userName ?? '' },
    { header: 'Jumlah Item', accessor: (row: any) => row.itemCount ?? 0, width: 24 },
    { header: 'Total Selisih', accessor: (row: any) => row.totalDifference ?? 0, width: 28 },
    { header: 'Status', accessor: (row: any) => row.status ?? '', width: 24 },
  ]

  const exportConfig = {
    title: 'Laporan Stock Opname',
    columns: exportColumns,
    data: data as unknown as Record<string, unknown>[],
    filename: 'laporan-stock-opname',
    summaryRow: {
      'No Opname': 'TOTAL',
      'Tanggal': '',
      'Petugas': '',
      'Jumlah Item': totals.totalItems,
      'Total Selisih': totals.totalDifference,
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

  if (loading) return <OpnameReportSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Laporan Stock Opname</h1>
            <p className="text-slate-500 text-sm mt-1">Laporan hasil pengecekan fisik stok barang ATK</p>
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
      </motion.div>

      {/* Table */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Opname</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="w-40">Petugas</TableHead>
                    <TableHead className="w-28 text-right">Jumlah Item</TableHead>
                    <TableHead className="w-32 text-right">Total Selisih</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                        <ClipboardCheck className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data stock opname</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => (
                      <TableRow key={item.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                        <TableCell className="text-slate-600">
                          {item.date ? format(new Date(item.date), 'dd/MM/yyyy') : '-'}
                        </TableCell>
                        <TableCell className="font-medium text-slate-900">{item.userName ?? '-'}</TableCell>
                        <TableCell className="text-right font-semibold">{item.itemCount}</TableCell>
                        <TableCell className={`text-right font-semibold ${item.totalDifference !== 0 ? 'text-red-600' : 'text-slate-900'}`}>
                          {item.totalDifference !== 0 ? (item.totalDifference > 0 ? '+' : '') + item.totalDifference : '-'}
                        </TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                  {/* Summary Row */}
                  {data.length > 0 && (
                    <TableRow className="bg-slate-100 font-bold">
                      <TableCell colSpan={3} className="text-slate-700">TOTAL</TableCell>
                      <TableCell className="text-right text-slate-900">{totals.totalItems.toLocaleString('id-ID')}</TableCell>
                      <TableCell className={`text-right ${totals.totalDifference !== 0 ? 'text-red-600' : 'text-slate-900'}`}>
                        {totals.totalDifference !== 0 ? (totals.totalDifference > 0 ? '+' : '') + totals.totalDifference : '-'}
                      </TableCell>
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
