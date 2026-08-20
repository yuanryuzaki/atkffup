'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Search, ShieldCheck, AlertTriangle, AlertOctagon, PackageX, BarChart3,
} from 'lucide-react'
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

interface StockItem {
  id: string
  code: string
  name: string
  categoryId: string
  categoryName: string
  currentStock: number
  minStock: number
  maxStock: number | null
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

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-10 w-40" />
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

export function StockPage() {
  const [data, setData] = useState<StockItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [categories, setCategories] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (categoryFilter) params.set('categoryId', categoryFilter)
      const res = await fetch(`/api/stock?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data stok')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, categoryFilter])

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

  // ── Summary counts ────────────────────────────────────────────────

  const summary = data.reduce(
    (acc, item) => {
      switch (item.status) {
        case 'AMAN': acc.aman++; break
        case 'MINIMUM': acc.minimum++; break
        case 'KRITIS': acc.kritis++; break
        case 'HABIS': acc.habis++; break
      }
      return acc
    },
    { aman: 0, minimum: 0, kritis: 0, habis: 0 },
  )

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <StockSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Monitoring Stok</h1>
        <p className="text-slate-500 text-sm mt-1">Pantau level stok barang ATK secara real-time</p>
      </motion.div>

      {/* Summary Cards */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-700">{summary.aman}</p>
              <p className="text-xs text-slate-500">Total Aman</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-700">{summary.minimum}</p>
              <p className="text-xs text-slate-500">Total Minimum</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-100">
              <AlertOctagon className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-700">{summary.kritis}</p>
              <p className="text-xs text-slate-500">Total Kritis</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-slate-400">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-slate-100">
              <PackageX className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-600">{summary.habis}</p>
              <p className="text-xs text-slate-500">Total Habis</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card>
          <CardContent className="p-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari nama atau kode barang..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-40">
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
              <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="Semua Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Kategori</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-24">Kode</TableHead>
                    <TableHead>Nama Barang</TableHead>
                    <TableHead className="w-32">Kategori</TableHead>
                    <TableHead className="w-28 text-right">Stok Saat Ini</TableHead>
                    <TableHead className="w-24 text-right">Min Stok</TableHead>
                    <TableHead className="w-24 text-right">Maks Stok</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                        <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data stok</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => (
                      <TableRow key={item.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                        <TableCell className="font-medium text-slate-900">{item.name}</TableCell>
                        <TableCell className="text-slate-600">{item.categoryName ?? '-'}</TableCell>
                        <TableCell className="text-right font-semibold">{item.currentStock}</TableCell>
                        <TableCell className="text-right text-slate-500">{item.minStock}</TableCell>
                        <TableCell className="text-right text-slate-500">{item.maxStock ?? '-'}</TableCell>
                        <TableCell>{getStatusBadge(item.status)}</TableCell>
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
