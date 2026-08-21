'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  BarChart3, Building2, TrendingUp, FileDown, FileSpreadsheet, Printer,
} from 'lucide-react'
import { exportPDF, exportExcel, exportPrint } from '@/lib/export-utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// ── Types ────────────────────────────────────────────────────────────────

interface UsageItem {
  id: string
  name: string
  code: string
  categoryName: string
  totalUsed: number
  unitPrice: number
  totalValue: number
}

interface UsageUnit {
  id: string
  name: string
  code: string
  totalDistributions: number
}

// ── Helpers ──────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function UsageReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-10 w-64" />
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

export function ReportsUsagePage() {
  const [itemsData, setItemsData] = useState<UsageItem[]>([])
  const [unitsData, setUnitsData] = useState<UsageUnit[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('items')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/reports?type=usage')
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      const payload = Array.isArray(json) ? {} : (json.data ?? json)
      setItemsData(Array.isArray(payload?.topItems) ? payload.topItems : [])
      setUnitsData(Array.isArray(payload?.topUnits) ? payload.topUnits : [])
    } catch {
      toast.error('Gagal memuat laporan penggunaan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Export Handlers ───────────────────────────────────────────────

  const getItemsConfig = () => ({
    title: 'Laporan Penggunaan ATK - Barang Paling Banyak Digunakan',
    columns: [
      { header: 'No', accessor: (row: any) => row.no ?? 0, width: 12 },
      { header: 'Nama Barang', accessor: (row: any) => row.name ?? '' },
      { header: 'Total Qty Didistribusi', accessor: (row: any) => row.totalUsed ?? 0, width: 36 },
    ],
    data: itemsData.map((item, i) => ({ ...item, no: i + 1 })) as unknown as Record<string, unknown>[],
    filename: 'laporan-penggunaan-barang',
  })

  const getUnitsConfig = () => ({
    title: 'Laporan Penggunaan ATK - Unit Paling Aktif',
    columns: [
      { header: 'No', accessor: (row: any) => row.no ?? 0, width: 12 },
      { header: 'Nama Unit', accessor: (row: any) => row.name ?? '' },
      { header: 'Total Distribusi', accessor: (row: any) => row.totalDistributions ?? 0, width: 32 },
    ],
    data: unitsData.map((unit, i) => ({ ...unit, no: i + 1 })) as unknown as Record<string, unknown>[],
    filename: 'laporan-penggunaan-unit',
  })

  const handleExportPDF = () => {
    const currentData = activeTab === 'items' ? itemsData : unitsData
    if (currentData.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportPDF(activeTab === 'items' ? getItemsConfig() : getUnitsConfig())
  }
  const handleExportExcel = () => {
    const currentData = activeTab === 'items' ? itemsData : unitsData
    if (currentData.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportExcel(activeTab === 'items' ? getItemsConfig() : getUnitsConfig())
  }
  const handleExportPrint = () => {
    const currentData = activeTab === 'items' ? itemsData : unitsData
    if (currentData.length === 0) { toast.error('Tidak ada data untuk diekspor'); return }
    exportPrint(activeTab === 'items' ? getItemsConfig() : getUnitsConfig())
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <UsageReportSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Penggunaan ATK</h1>
        <p className="text-slate-500 text-sm mt-1">Analisis penggunaan barang ATK berdasarkan item dan unit</p>
      </motion.div>

      {/* Tabs & Export */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <TabsList>
              <TabsTrigger value="items" className="gap-1.5">
                <TrendingUp className="w-4 h-4" />
                Barang Paling Banyak Digunakan
              </TabsTrigger>
              <TabsTrigger value="units" className="gap-1.5">
                <Building2 className="w-4 h-4" />
                Unit Paling Aktif
              </TabsTrigger>
            </TabsList>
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

          {/* Tab 1: Top Items */}
          <TabsContent value="items">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Barang Paling Banyak Digunakan</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="max-h-[calc(100vh-280px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-12 text-center">No</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-36 text-right">Total Qty Didistribusi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {itemsData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-12 text-slate-400">
                            <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-40" />
                            <p>Tidak ada data penggunaan</p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        itemsData.map((item, idx) => (
                          <TableRow key={idx} className="hover:bg-slate-50/50">
                            <TableCell className="text-center text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-medium text-slate-900">{item.name ?? '-'}</TableCell>
                            <TableCell className="text-right font-semibold">{(item.totalUsed ?? 0).toLocaleString('id-ID')}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 2: Top Units */}
          <TabsContent value="units">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Unit Paling Aktif</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="max-h-[calc(100vh-280px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-12 text-center">No</TableHead>
                        <TableHead>Nama Unit</TableHead>
                        <TableHead className="w-40 text-right">Total Distribusi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {unitsData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-12 text-slate-400">
                            <Building2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
                            <p>Tidak ada data unit</p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        unitsData.map((unit, idx) => (
                          <TableRow key={idx} className="hover:bg-slate-50/50">
                            <TableCell className="text-center text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-medium text-slate-900">{unit.name ?? '-'}</TableCell>
                            <TableCell className="text-right font-semibold">{(unit.totalDistributions ?? 0).toLocaleString('id-ID')}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  )
}
