'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Plus, Eye, Trash2, FileText, X } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useAppStore } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

interface SelectOption {
  id: string
  label: string
}

interface RequestListItem {
  id: string
  requestNo: string
  date: string
  purpose?: string
  status: string
  notes?: string
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  _count?: { details: number }
}

interface RequestDetail {
  id: string
  requestNo: string
  date: string
  purpose?: string
  status: string
  notes?: string
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  details: {
    id: string
    quantity: number
    approvedQty: number
    notes?: string
    item: { id: string; name: string; code: string; unit?: { name: string } }
  }[]
  approvals?: {
    id: string
    status: string
    notes?: string
    createdAt: string
    user: { id: string; name: string }
  }[]
}

interface DetailRow {
  itemId: string
  quantity: number
  notes: string
}

// ── Constants ────────────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  DIAJUKAN: 'bg-blue-100 text-blue-700',
  DIPROSES: 'bg-amber-100 text-amber-700',
  DISETUJUI: 'bg-emerald-100 text-emerald-700',
  DITOLAK: 'bg-red-100 text-red-700',
  SELESAI: 'bg-green-100 text-green-700',
  SEBAGIAN_DIPENUHI: 'bg-orange-100 text-orange-700',
  DRAFT: 'bg-slate-100 text-slate-600',
  DIBATALKAN: 'bg-slate-200 text-slate-500',
}

const statusLabels: Record<string, string> = {
  DIAJUKAN: 'Diajukan',
  DIPROSES: 'Diproses',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
  SELESAI: 'Selesai',
  SEBAGIAN_DIPENUHI: 'Sebagian Dipenuhi',
  DRAFT: 'Draft',
  DIBATALKAN: 'Dibatalkan',
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function MyRequestsSkeleton() {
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

// ── Main Component ───────────────────────────────────────────────────────

export function MyRequestsPage() {
  const { user } = useAppStore()
  const [data, setData] = useState<RequestListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<SelectOption[]>([])

  // Create dialog
  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formDate, setFormDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [formPurpose, setFormPurpose] = useState('')
  const [rows, setRows] = useState<DetailRow[]>([{ itemId: '', quantity: 1, notes: '' }])

  // View dialog
  const [viewOpen, setViewOpen] = useState(false)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewData, setViewData] = useState<RequestDetail | null>(null)

  // Cancel dialog
  const [cancelId, setCancelId] = useState<string | null>(null)
  const [canceling, setCanceling] = useState(false)

  const fetchData = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/requests?userId=${user.id}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data permintaan')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=items')
      if (res.ok) setItems(await res.json())
    } catch {
      // silent
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchItems() }, [fetchItems])

  // ── Row Management ────────────────────────────────────────────────

  const addRow = () => setRows([...rows, { itemId: '', quantity: 1, notes: '' }])

  const removeRow = (index: number) => {
    if (rows.length <= 1) return
    setRows(rows.filter((_, i) => i !== index))
  }

  const updateRow = (index: number, field: keyof DetailRow, value: string | number) => {
    const updated = [...rows]
    updated[index] = { ...updated[index], [field]: value }
    setRows(updated)
  }

  // ── Create ────────────────────────────────────────────────────────

  const openCreate = () => {
    setFormDate(format(new Date(), 'yyyy-MM-dd'))
    setFormPurpose('')
    setRows([{ itemId: '', quantity: 1, notes: '' }])
    setFormOpen(true)
  }

  const handleSubmit = async () => {
    if (!user?.id || !user?.workUnitId) {
      toast.error('Data pengguna belum lengkap (unit kerja)')
      return
    }
    if (!formPurpose.trim()) {
      toast.error('Keperluan wajib diisi')
      return
    }
    const validRows = rows.filter((r) => r.itemId && r.quantity > 0)
    if (validRows.length === 0) {
      toast.error('Tambahkan minimal 1 barang dengan jumlah > 0')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          workUnitId: user.workUnitId,
          date: formDate,
          purpose: formPurpose,
          details: validRows.map((r) => ({
            itemId: r.itemId,
            quantity: r.quantity,
            notes: r.notes || undefined,
          })),
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success('Permintaan berhasil diajukan')
      setFormOpen(false)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── View Detail ───────────────────────────────────────────────────

  const openView = async (record: RequestListItem) => {
    setViewData(null)
    setViewOpen(true)
    setViewLoading(true)
    try {
      const res = await fetch(`/api/requests/${record.id}`)
      if (res.ok) {
        setViewData(await res.json())
      } else {
        toast.error('Gagal memuat detail')
      }
    } catch {
      toast.error('Gagal memuat detail')
    } finally {
      setViewLoading(false)
    }
  }

  // ── Cancel ────────────────────────────────────────────────────────

  const handleCancel = async () => {
    if (!cancelId || !user) return
    setCanceling(true)
    try {
      const res = await fetch(`/api/requests/${cancelId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DIBATALKAN', userId: user.id }),
      })
      if (!res.ok) throw new Error('Gagal membatalkan')
      toast.success('Permintaan berhasil dibatalkan')
      setCancelId(null)
      fetchData()
    } catch {
      toast.error('Gagal membatalkan permintaan')
    } finally {
      setCanceling(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <MyRequestsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Permintaan Saya</h1>
          <p className="text-slate-500 text-sm mt-1">Daftar permintaan yang Anda buat</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Buat Permintaan
        </Button>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="min-w-48">Keperluan</TableHead>
                    <TableHead className="w-32">Status</TableHead>
                    <TableHead className="w-24 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-slate-400">
                        <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Belum ada permintaan</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((record) => (
                      <TableRow key={record.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{record.requestNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-slate-600 max-w-64 truncate">{record.purpose || '-'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={statusColors[record.status] || ''}>
                            {statusLabels[record.status] || record.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openView(record)}>
                              <Eye className="w-4 h-4 text-slate-500" />
                            </Button>
                            {(record.status === 'DRAFT' || record.status === 'DIAJUKAN') && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setCancelId(record.id)}
                              >
                                <X className="w-4 h-4 text-red-500" />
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

      {/* Create Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="w-auto min-w-[95vw] sm:min-w-[90vw] lg:min-w-[800px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Buat Permintaan ATK</DialogTitle>
          </DialogHeader>

          {/* Header Section */}
          <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Informasi Permintaan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <Label>Unit Kerja</Label>
                <Input value={user?.workUnitName ?? '-'} disabled className="mt-1 bg-slate-50" />
              </div>
              <div className="sm:col-span-2">
                <Label>Keperluan <span className="text-red-500">*</span></Label>
                <Textarea
                  value={formPurpose}
                  onChange={(e) => setFormPurpose(e.target.value)}
                  placeholder="Jelaskan keperluan permintaan ATK..."
                  className="mt-1"
                  rows={3}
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

            <div className="max-h-[50vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Barang</TableHead>
                    <TableHead className="w-40">Jumlah</TableHead>
                    <TableHead className="min-w-48">Catatan</TableHead>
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
                          min={1}
                          value={row.quantity || ''}
                          onChange={(e) => updateRow(idx, 'quantity', Number(e.target.value))}
                          placeholder="0"
                          className="w-full"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={row.notes}
                          onChange={(e) => updateRow(idx, 'notes', e.target.value)}
                          placeholder="Catatan (opsional)"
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
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Ajukan Permintaan'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detail Permintaan {viewData?.requestNo}</DialogTitle>
          </DialogHeader>
          {viewLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : viewData ? (
            <div className="space-y-4">
              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Permintaan</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.requestNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Kerja</p>
                  <p className="font-medium text-slate-900">{viewData.workUnit?.name ?? '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge variant="secondary" className={statusColors[viewData.status] || ''}>
                    {statusLabels[viewData.status] || viewData.status}
                  </Badge>
                </div>
                {viewData.purpose && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Keperluan</p>
                    <p className="font-medium text-slate-900">{viewData.purpose}</p>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Daftar Barang</h4>
                <div className="max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-24 text-right">Jumlah</TableHead>
                        <TableHead className="w-28 text-right">Disetujui</TableHead>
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
                            {d.item.unit && <span className="text-xs text-slate-400 ml-1">({d.item.unit.name})</span>}
                          </TableCell>
                          <TableCell className="text-right">{d.quantity}</TableCell>
                          <TableCell className="text-right font-semibold">{d.approvedQty || '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Approval History */}
              {viewData.approvals && viewData.approvals.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Riwayat Persetujuan</h4>
                  <div className="space-y-2">
                    {viewData.approvals.map((a) => (
                      <div key={a.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg text-sm">
                        <Badge variant="secondary" className={a.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                          {a.status === 'APPROVED' ? 'Disetujui' : 'Ditolak'}
                        </Badge>
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{a.user.name}</p>
                          <p className="text-xs text-slate-500">{format(new Date(a.createdAt), 'dd MMMM yyyy HH:mm')}</p>
                          {a.notes && <p className="text-slate-600 mt-0.5">{a.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={!!cancelId} onOpenChange={(open) => { if (!open) setCancelId(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Batalkan Permintaan?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600">
            Anda yakin ingin membatalkan permintaan ini? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setCancelId(null)}>Batal</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={canceling}>
              {canceling ? 'Membatalkan...' : 'Ya, Batalkan'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
