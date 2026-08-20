'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Plus, Search, Pencil, Trash2, Package,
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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface Item {
  id: string
  code: string
  name: string
  barcode?: string
  categoryId: string
  categoryName?: string
  unitId: string
  unitName?: string
  brand?: string
  specification?: string
  storageLocation?: string
  currentStock: number
  minStock: number
  maxStock?: number
  unitPrice: number
  notes?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface SelectOption {
  id: string
  label: string
}

interface FormData {
  name: string
  categoryId: string
  unitId: string
  brand: string
  specification: string
  storageLocation: string
  minStock: number
  maxStock: number
  unitPrice: number
  notes: string
}

const emptyForm: FormData = {
  name: '',
  categoryId: '',
  unitId: '',
  brand: '',
  specification: '',
  storageLocation: '',
  minStock: 0,
  maxStock: 0,
  unitPrice: 0,
  notes: '',
}

// ── Helpers ──────────────────────────────────────────────────────────────

function getStockStatus(item: Item) {
  if (item.currentStock > item.minStock) return { label: 'Aman', color: 'bg-emerald-100 text-emerald-700' }
  if (item.currentStock > 0 && item.currentStock <= item.minStock) return { label: 'Minimum', color: 'bg-amber-100 text-amber-700' }
  if (item.currentStock === 0 && item.minStock > 0) return { label: 'Kritis', color: 'bg-red-100 text-red-700' }
  return { label: 'Habis', color: 'bg-slate-100 text-slate-500' }
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val)
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function ItemsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-32" />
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

export function ItemsPage() {
  const [data, setData] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [categories, setCategories] = useState<SelectOption[]>([])
  const [units, setUnits] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (categoryFilter) params.set('categoryId', categoryFilter)
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/items?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data barang')
    } finally {
      setLoading(false)
    }
  }, [search, categoryFilter, statusFilter])

  const fetchSelectOptions = useCallback(async () => {
    try {
      const [catRes, unitRes] = await Promise.all([
        fetch('/api/select-options?type=categories'),
        fetch('/api/select-options?type=units'),
      ])
      if (catRes.ok) setCategories((await catRes.json()) ?? [])
      if (unitRes.ok) setUnits((await unitRes.json()) ?? [])
    } catch {
      // silent fail for select options
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchSelectOptions() }, [fetchSelectOptions])

  // ── Dialog helpers ────────────────────────────────────────────────

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (item: Item) => {
    setEditing(item)
    setForm({
      name: item.name,
      categoryId: item.categoryId,
      unitId: item.unitId,
      brand: item.brand ?? '',
      specification: item.specification ?? '',
      storageLocation: item.storageLocation ?? '',
      minStock: item.minStock,
      maxStock: item.maxStock ?? 0,
      unitPrice: item.unitPrice,
      notes: item.notes ?? '',
    })
    setDialogOpen(true)
  }

  // ── Submit ────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('Nama barang wajib diisi'); return }
    if (!form.categoryId) { toast.error('Kategori wajib dipilih'); return }
    if (!form.unitId) { toast.error('Satuan wajib dipilih'); return }

    setSubmitting(true)
    try {
      const url = editing ? `/api/items/${editing.id}` : '/api/items'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success(editing ? 'Barang berhasil diperbarui' : 'Barang berhasil ditambahkan')
      setDialogOpen(false)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Delete ────────────────────────────────────────────────────────

  const [deleting, setDeleting] = useState<Item | null>(null)

  const handleDelete = async () => {
    if (!deleting) return
    try {
      const res = await fetch(`/api/items/${deleting.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      toast.success('Barang berhasil dihapus')
      setDeleteOpen(false)
      setDeleting(null)
      fetchData()
    } catch {
      toast.error('Gagal menghapus barang')
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <ItemsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Barang</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola master data barang ATK</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Tambah Barang
        </Button>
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
                  placeholder="Cari nama atau kode barang..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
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
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="true">Aktif</SelectItem>
                  <SelectItem value="false">Tidak Aktif</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-24">Kode</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead className="w-32">Kategori</TableHead>
                    <TableHead className="w-20">Satuan</TableHead>
                    <TableHead className="w-28">Merek</TableHead>
                    <TableHead className="w-16 text-right">Stok</TableHead>
                    <TableHead className="w-16 text-right">Min</TableHead>
                    <TableHead className="w-32 text-right">Harga</TableHead>
                    <TableHead className="w-24">Status</TableHead>
                    <TableHead className="w-24 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-12 text-slate-400">
                        <Package className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data barang</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((item) => {
                      const status = getStockStatus(item)
                      return (
                        <TableRow key={item.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-mono text-xs text-slate-600">{item.code}</TableCell>
                          <TableCell className="font-medium text-slate-900">{item.name}</TableCell>
                          <TableCell className="text-slate-600">{item.categoryName ?? '-'}</TableCell>
                          <TableCell className="text-slate-600">{item.unitName ?? '-'}</TableCell>
                          <TableCell className="text-slate-600">{item.brand ?? '-'}</TableCell>
                          <TableCell className="text-right font-medium">{item.currentStock}</TableCell>
                          <TableCell className="text-right text-slate-500">{item.minStock}</TableCell>
                          <TableCell className="text-right text-slate-700 text-sm">{formatCurrency(item.unitPrice)}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={status.color}>
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-center gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}>
                                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setDeleting(item); setDeleteOpen(true) }}>
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Barang' : 'Tambah Barang Baru'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="sm:col-span-2">
              <Label htmlFor="name">Nama Barang <span className="text-red-500">*</span></Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama barang" className="mt-1" />
            </div>
            <div>
              <Label>Kategori <span className="text-red-500">*</span></Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Satuan <span className="text-red-500">*</span></Label>
              <Select value={form.unitId} onValueChange={(v) => setForm({ ...form, unitId: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Pilih satuan" /></SelectTrigger>
                <SelectContent>
                  {units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="brand">Merek</Label>
              <Input id="brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Merek" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="specification">Spesifikasi</Label>
              <Input id="specification" value={form.specification} onChange={(e) => setForm({ ...form, specification: e.target.value })} placeholder="Spesifikasi" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="storageLocation">Lokasi Penyimpanan</Label>
              <Input id="storageLocation" value={form.storageLocation} onChange={(e) => setForm({ ...form, storageLocation: e.target.value })} placeholder="Lokasi penyimpanan" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="unitPrice">Harga Satuan (Rp)</Label>
              <Input id="unitPrice" type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} placeholder="0" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="minStock">Stok Minimum</Label>
              <Input id="minStock" type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })} placeholder="0" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="maxStock">Stok Maksimum</Label>
              <Input id="maxStock" type="number" value={form.maxStock} onChange={(e) => setForm({ ...form, maxStock: Number(e.target.value) })} placeholder="0" className="mt-1" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="notes">Catatan</Label>
              <Input id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Catatan tambahan" className="mt-1" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Barang'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Barang</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus barang &quot;{deleting?.name}&quot;? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
