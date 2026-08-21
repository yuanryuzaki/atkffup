'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Plus, Search, Eye, PackageOpen, Trash2, X, FileText,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { useAppStore } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

interface StockInRecord {
  id: string
  transactionNo: string
  date: string
  supplierId: string
  supplierName?: string
  invoiceNo: string
  poNo?: string
  totalAmount: number
  notes?: string
  userId: string
  userName?: string
  createdAt: string
}

interface StockInDetail {
  id: string
  stockInId: string
  itemId: string
  quantity: number
  unitPrice: number
  subtotal: number
  item?: {
    id: string
    name: string
    code: string
    unit?: { name: string }
  }
}

interface SelectOption {
  id: string
  label: string
}

interface DetailRow {
  itemId: string
  quantity: number
  unitPrice: number
}

interface HeaderForm {
  date: string
  supplierId: string
  invoiceNo: string
  poNo: string
  notes: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

function formatCurrency(val: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val)
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockInSkeleton() {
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

export function StockInPage() {
  const { user } = useAppStore()
  const [data, setData] = useState<StockInRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [suppliers, setSuppliers] = useState<SelectOption[]>([])
  const [items, setItems] = useState<SelectOption[]>([])

  // Dialogs
  const [formOpen, setFormOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form state
  const emptyHeader: HeaderForm = {
    date: format(new Date(), 'yyyy-MM-dd'),
    supplierId: '',
    invoiceNo: '',
    poNo: '',
    notes: '',
  }
  const [header, setHeader] = useState<HeaderForm>(emptyHeader)
  const [rows, setRows] = useState<DetailRow[]>([{ itemId: '', quantity: 0, unitPrice: 0 }])

  // View detail
  const [viewData, setViewData] = useState<StockInRecord | null>(null)
  const [viewDetails, setViewDetails] = useState<StockInDetail[]>([])
  const [viewLoading, setViewLoading] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      const res = await fetch(`/api/stock-in?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data barang masuk')
    } finally {
      setLoading(false)
    }
  }, [search])

  const fetchSelectOptions = useCallback(async () => {
    try {
      const [supRes, itemRes] = await Promise.all([
        fetch('/api/select-options?type=suppliers'),
        fetch('/api/select-options?type=items'),
      ])
      if (supRes.ok) setSuppliers((await supRes.json()) ?? [])
      if (itemRes.ok) setItems((await itemRes.json()) ?? [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchSelectOptions() }, [fetchSelectOptions])

  // ── Row management ────────────────────────────────────────────────

  const addRow = () => {
    setRows([...rows, { itemId: '', quantity: 0, unitPrice: 0 }])
  }

  const removeRow = (index: number) => {
    if (rows.length <= 1) return
    setRows(rows.filter((_, i) => i !== index))
  }

  const updateRow = (index: number, field: keyof DetailRow, value: string | number) => {
    const updated = [...rows]
    updated[index] = { ...updated[index], [field]: value }
    setRows(updated)
  }

  const totalAmount = rows.reduce((sum, r) => sum + r.quantity * r.unitPrice, 0)

  // ── Submit ────────────────────────────────────────────────────────

  const openForm = () => {
    setHeader(emptyHeader)
    setRows([{ itemId: '', quantity: 0, unitPrice: 0 }])
    setFormOpen(true)
  }

  const handleSubmit = async () => {
    if (!header.date) { toast.error('Tanggal wajib diisi'); return }
    if (!header.supplierId) { toast.error('Supplier wajib dipilih'); return }
    if (!header.invoiceNo.trim()) { toast.error('No Invoice wajib diisi'); return }
    const validRows = rows.filter((r) => r.itemId && r.quantity > 0)
    if (validRows.length === 0) { toast.error('Tambahkan minimal 1 barang dengan jumlah > 0'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/stock-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...header,
          userId: user?.id,
          details: validRows.map((r) => ({
            itemId: r.itemId,
            quantity: r.quantity,
            unitPrice: r.unitPrice,
          })),
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success('Transaksi barang masuk berhasil disimpan')
      setFormOpen(false)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── View Detail ───────────────────────────────────────────────────

  const openView = async (record: StockInRecord) => {
    setViewData(record)
    setViewDetails([])
    setViewOpen(true)
    setViewLoading(true)
    try {
      const res = await fetch(`/api/stock-in/${record.id}`)
      if (res.ok) {
        const json = await res.json()
        setViewDetails(json.details ?? [])
      }
    } catch {
      toast.error('Gagal memuat detail transaksi')
    } finally {
      setViewLoading(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <StockInSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barang Masuk</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola penerimaan barang ATK dari supplier</p>
        </div>
        <Button onClick={openForm} className="gap-2">
          <Plus className="w-4 h-4" /> Tambah Barang Masuk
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
                  placeholder="Cari no transaksi, invoice, atau supplier..."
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
                    <TableHead className="w-40">No Transaksi</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="w-36">Invoice</TableHead>
                    <TableHead className="w-36 text-right">Total</TableHead>
                    <TableHead className="w-32">Petugas</TableHead>
                    <TableHead className="w-20 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                        <PackageOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data barang masuk</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((record) => (
                      <TableRow key={record.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{record.transactionNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-medium text-slate-900">{record.supplierName ?? '-'}</TableCell>
                        <TableCell className="text-slate-600">{record.invoiceNo}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(record.totalAmount)}</TableCell>
                        <TableCell className="text-slate-600">{record.userName ?? '-'}</TableCell>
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

      {/* Add Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="w-auto min-w-[95vw] sm:min-w-[90vw] lg:min-w-[800px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tambah Barang Masuk</DialogTitle>
          </DialogHeader>

          {/* Header Section */}
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Header Transaksi</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Tanggal <span className="text-red-500">*</span></Label>
                <Input
                  type="date"
                  value={header.date}
                  onChange={(e) => setHeader({ ...header, date: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Supplier <span className="text-red-500">*</span></Label>
                <Select value={header.supplierId} onValueChange={(v) => setHeader({ ...header, supplierId: v })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Pilih supplier" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>No Invoice <span className="text-red-500">*</span></Label>
                <Input
                  value={header.invoiceNo}
                  onChange={(e) => setHeader({ ...header, invoiceNo: e.target.value })}
                  placeholder="INV-001"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>No PO</Label>
                <Input
                  value={header.poNo}
                  onChange={(e) => setHeader({ ...header, poNo: e.target.value })}
                  placeholder="PO-001"
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Catatan</Label>
                <Textarea
                  value={header.notes}
                  onChange={(e) => setHeader({ ...header, notes: e.target.value })}
                  placeholder="Catatan tambahan"
                  className="mt-1"
                  rows={2}
                />
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Detail Barang</h3>
              <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Tambah Barang
              </Button>
            </div>

            {/* Detail Rows */}
            <div className="max-h-[50vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Barang</TableHead>
                    <TableHead className="w-40">Jumlah</TableHead>
                    <TableHead className="w-44">Harga Satuan</TableHead>
                    <TableHead className="w-44">Subtotal</TableHead>
                    <TableHead className="w-16"> </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="text-slate-500 text-sm">{idx + 1}</TableCell>
                      <TableCell>
                        <Select
                          value={row.itemId}
                          onValueChange={(v) => updateRow(idx, 'itemId', v)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Pilih barang" />
                          </SelectTrigger>
                          <SelectContent>
                            {items.map((item) => (
                              <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          value={row.quantity || ''}
                          onChange={(e) => updateRow(idx, 'quantity', Number(e.target.value))}
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          value={row.unitPrice || ''}
                          onChange={(e) => updateRow(idx, 'unitPrice', Number(e.target.value))}
                          placeholder="0"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={formatCurrency(row.quantity * row.unitPrice)}
                          readOnly
                          className="bg-slate-50 text-slate-600"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => removeRow(idx)}
                          disabled={rows.length <= 1}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Total */}
            <div className="flex justify-end pt-3 border-t">
              <div className="text-right">
                <p className="text-sm text-slate-500">Total Amount</p>
                <p className="text-xl font-bold text-slate-900">{formatCurrency(totalAmount)}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Barang Masuk</DialogTitle>
          </DialogHeader>
          {viewData && (
            <div className="space-y-4">
              {/* Transaction Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Transaksi</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.transactionNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Supplier</p>
                  <p className="font-medium text-slate-900">{viewData.supplierName ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Invoice</p>
                  <p className="font-medium text-slate-900">{viewData.invoiceNo}</p>
                </div>
                {viewData.poNo && (
                  <div>
                    <p className="text-xs text-slate-500">No PO</p>
                    <p className="font-medium text-slate-900">{viewData.poNo}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-slate-500">Petugas</p>
                  <p className="font-medium text-slate-900">{viewData.userName ?? '-'}</p>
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
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-24 text-right">Jumlah</TableHead>
                        <TableHead className="w-32 text-right">Harga Satuan</TableHead>
                        <TableHead className="w-36 text-right">Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewDetails.map((d, idx) => (
                        <TableRow key={d.id}>
                          <TableCell className="text-slate-500">{idx + 1}</TableCell>
                          <TableCell className="font-medium">
                            <span className="font-mono text-xs text-slate-500">{d.item?.code ?? ''}</span>
                            {' — '}
                            {d.item?.name ?? d.itemId}
                          </TableCell>
                          <TableCell className="text-right">{d.quantity}</TableCell>
                          <TableCell className="text-right">{formatCurrency(d.unitPrice)}</TableCell>
                          <TableCell className="text-right font-semibold">{formatCurrency(d.subtotal)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>

              {/* Total */}
              <div className="flex justify-end pt-2 border-t">
                <div className="text-right">
                  <p className="text-sm text-slate-500">Total</p>
                  <p className="text-xl font-bold text-slate-900">{formatCurrency(viewData.totalAmount)}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
