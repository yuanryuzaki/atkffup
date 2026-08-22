'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Plus, Search, Eye, ClipboardCheck, AlertTriangle, CheckCircle2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'

// ── Types ────────────────────────────────────────────────────────────────

interface OpnameRecord {
  id: string
  opnameNo: string
  date: string
  userId: string
  userName?: string
  notes?: string
  status: string
  itemCount: number
  createdAt: string
}

interface OpnameItem {
  id: string
  stockOpnameId: string
  itemId: string
  itemName?: string
  itemCode?: string
  systemStock: number
  physicalStock: number
  difference: number
}

interface StockItemForOpname {
  id: string
  code: string
  name: string
  currentStock: number
  categoryName?: string
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockOpnameSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 mb-4">
            <Skeleton className="h-10 flex-1" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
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

// ── Main Component ───────────────────────────────────────────────────────

export function StockOpnamePage() {
  const [data, setData] = useState<OpnameRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Form dialog
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formDate, setFormDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [formNotes, setFormNotes] = useState('')
  const [allItems, setAllItems] = useState<StockItemForOpname[]>([])
  const [itemsLoading, setItemsLoading] = useState(false)
  const [physicalStocks, setPhysicalStocks] = useState<Record<string, number>>({})

  // View dialog
  const [viewOpen, setViewOpen] = useState(false)
  const [viewData, setViewData] = useState<OpnameRecord | null>(null)
  const [viewDetails, setViewDetails] = useState<OpnameItem[]>([])
  const [viewLoading, setViewLoading] = useState(false)

  // Approve dialog
  const [approveOpen, setApproveOpen] = useState(false)
  const [approving, setApproving] = useState<OpnameRecord | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      const res = await fetch(`/api/stock-opname?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data stock opname')
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Form helpers ──────────────────────────────────────────────────

  const openForm = async () => {
    setFormDate(format(new Date(), 'yyyy-MM-dd'))
    setFormNotes('')
    setPhysicalStocks({})
    setFormOpen(true)
    setItemsLoading(true)
    try {
      const res = await fetch('/api/stock')
      if (res.ok) {
        const json = await res.json()
        const items = (json.data ?? json).map((item: any) => ({
          id: item.id,
          code: item.code,
          name: item.name,
          currentStock: item.currentStock,
          categoryName: item.categoryName,
        }))
        setAllItems(items)
      }
    } catch {
      toast.error('Gagal memuat daftar barang')
    } finally {
      setItemsLoading(false)
    }
  }

  const updatePhysicalStock = (itemId: string, value: string) => {
    const num = value === '' ? 0 : Number(value)
    setPhysicalStocks((prev) => ({ ...prev, [itemId]: num }))
  }

  // Only show items where user has entered a value
  const filledItems = allItems.filter(
    (item) => physicalStocks[item.id] !== undefined && physicalStocks[item.id] !== 0,
  )

  // ── Submit ────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!formDate) { toast.error('Tanggal wajib diisi'); return }
    if (filledItems.length === 0) { toast.error('Masukkan stok fisik untuk minimal 1 barang'); return }

    const details = filledItems.map((item) => ({
      itemId: item.id,
      systemStock: item.currentStock,
      physicalStock: physicalStocks[item.id],
      difference: item.currentStock - physicalStocks[item.id],
    }))

    setSubmitting(true)
    try {
      const res = await fetch('/api/stock-opname', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: formDate,
          notes: formNotes,
          details,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success('Stock opname berhasil disimpan')
      setFormOpen(false)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── View Detail ───────────────────────────────────────────────────

  const openView = async (record: OpnameRecord) => {
    setViewData(record)
    setViewDetails([])
    setViewOpen(true)
    setViewLoading(true)
    try {
      const res = await fetch(`/api/stock-opname/${record.id}`)
      if (res.ok) {
        const json = await res.json()
        setViewDetails(json.details ?? [])
      }
    } catch {
      toast.error('Gagal memuat detail stock opname')
    } finally {
      setViewLoading(false)
    }
  }

  // ── Approve ───────────────────────────────────────────────────────

  const openApprove = (record: OpnameRecord) => {
    setApproving(record)
    setApproveOpen(true)
  }

  const handleApprove = async () => {
    if (!approving) return
    try {
      const res = await fetch(`/api/stock-opname`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: approving.id, status: 'APPROVED' }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyetujui')
      }
      toast.success('Stock opname berhasil disetujui')
      setApproveOpen(false)
      setApproving(null)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <StockOpnameSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stock Opname</h1>
          <p className="text-slate-500 text-sm mt-1">Pencatatan dan penyesuaian stok fisik barang ATK</p>
        </div>
        <Button onClick={openForm} className="gap-2">
          <Plus className="w-4 h-4" /> Buat Stock Opname
        </Button>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            {/* Search */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Cari no opname atau petugas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Table */}
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Opname</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="w-36">Petugas</TableHead>
                    <TableHead className="w-28 text-center">Jumlah Barang</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                    <TableHead className="w-24 text-center">Aksi</TableHead>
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
                    data.map((record) => (
                      <TableRow key={record.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{record.opnameNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-medium text-slate-900">{record.userName ?? '-'}</TableCell>
                        <TableCell className="text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold">
                            {record.itemCount}
                          </span>
                        </TableCell>
                        <TableCell>{getStatusBadge(record.status)}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openView(record)}>
                              <Eye className="w-4 h-4 text-slate-500" />
                            </Button>
                            {record.status === 'DRAFT' && (
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openApprove(record)}>
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              </Button>
                            )}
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

      {/* Add Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="w-auto min-w-[95vw] sm:min-w-[90vw] lg:min-w-[900px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Buat Stock Opname</DialogTitle>
          </DialogHeader>

          {/* Header fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div>
              <Label>Tanggal <span className="text-red-500">*</span></Label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Catatan</Label>
              <Input
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Catatan tambahan"
                className="mt-1"
              />
            </div>
          </div>

          {/* Items table */}
          <div className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Daftar Barang</h3>
              <p className="text-xs text-slate-500">Masukkan stok fisik pada barang yang dihitung</p>
            </div>

            {itemsLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="max-h-[60vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="w-28">Kode</TableHead>
                      <TableHead>Nama Barang</TableHead>
                      <TableHead className="w-32 text-right">Stok Sistem</TableHead>
                      <TableHead className="w-36">Stok Fisik</TableHead>
                      <TableHead className="w-32 text-right">Selisih</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allItems.map((item) => {
                      const phys = physicalStocks[item.id] ?? 0
                      const hasValue = physicalStocks[item.id] !== undefined && physicalStocks[item.id] !== 0
                      const diff = hasValue ? item.currentStock - phys : 0
                      return (
                        <TableRow key={item.id} className={hasValue ? 'bg-slate-50/80' : 'opacity-60'}>
                          <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                          <TableCell className="font-medium text-slate-900">{item.name}</TableCell>
                          <TableCell className="text-right text-slate-600">{item.currentStock}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              value={physicalStocks[item.id] ?? ''}
                              onChange={(e) => updatePhysicalStock(item.id, e.target.value)}
                              placeholder="-"
                              className="h-8"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            {hasValue && (
                              <span className={
                                diff > 0
                                  ? 'text-amber-600 font-semibold'
                                  : diff < 0
                                    ? 'text-red-600 font-semibold'
                                    : 'text-slate-500'
                              }>
                                {diff > 0 ? `+${diff}` : diff}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}

            {filledItems.length > 0 && (
              <div className="flex items-center gap-2 pt-2 border-t">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">{filledItems.length}</span> barang akan dicatat dalam stock opname
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Stock Opname'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Stock Opname</DialogTitle>
          </DialogHeader>
          {viewData && (
            <div className="space-y-4">
              {/* Transaction Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Opname</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.opnameNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Petugas</p>
                  <p className="font-medium text-slate-900">{viewData.userName ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  {getStatusBadge(viewData.status)}
                </div>
                {viewData.notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Catatan</p>
                    <p className="font-medium text-slate-900">{viewData.notes}</p>
                  </div>
                )}
              </div>

              {/* Detail Items */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Daftar Barang</h4>
                {viewLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : (
                  <div className="max-h-96 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead className="w-8">#</TableHead>
                          <TableHead className="w-24">Kode</TableHead>
                          <TableHead>Nama Barang</TableHead>
                          <TableHead className="w-28 text-right">Stok Sistem</TableHead>
                          <TableHead className="w-28 text-right">Stok Fisik</TableHead>
                          <TableHead className="w-28 text-right">Selisih</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {viewDetails.map((d, idx) => (
                          <TableRow key={d.id}>
                            <TableCell className="text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-mono text-xs text-slate-600">{d.itemCode ?? '-'}</TableCell>
                            <TableCell className="font-medium">{d.itemName ?? d.itemId}</TableCell>
                            <TableCell className="text-right">{d.systemStock}</TableCell>
                            <TableCell className="text-right font-medium">{d.physicalStock}</TableCell>
                            <TableCell className="text-right">
                              <span className={
                                d.difference > 0
                                  ? 'text-amber-600 font-semibold'
                                  : d.difference < 0
                                    ? 'text-red-600 font-semibold'
                                    : 'text-slate-500'
                              }>
                                {d.difference > 0 ? `+${d.difference}` : d.difference}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Dialog */}
      <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Setujui Stock Opname</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menyetujui stock opname &quot;{approving?.opnameNo}&quot;? Stok barang akan disesuaikan berdasarkan hasil opname ini. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove} className="bg-emerald-600 hover:bg-emerald-700">
              Setujui
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
