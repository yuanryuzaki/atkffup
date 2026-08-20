'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { CheckCircle, XCircle, Eye, ClipboardCheck, AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { useAppStore } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

interface ApprovalRequest {
  id: string
  requestNo: string
  date: string
  purpose?: string
  status: string
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  details: {
    id: string
    quantity: number
    item: {
      id: string
      name: string
      code: string
      currentStock: number
      unit?: { name: string }
    }
  }[]
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function ApprovalsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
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

export function ApprovalsPage() {
  const { user } = useAppStore()
  const [data, setData] = useState<ApprovalRequest[]>([])
  const [loading, setLoading] = useState(true)

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedReq, setSelectedReq] = useState<ApprovalRequest | null>(null)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/approvals')
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? json)
    } catch {
      toast.error('Gagal memuat data persetujuan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Open Dialog ───────────────────────────────────────────────────

  const openApprovalDialog = (req: ApprovalRequest) => {
    setSelectedReq(req)
    setNotes('')
    setDialogOpen(true)
  }

  // ── Submit Approval ───────────────────────────────────────────────

  const handleApproval = async (status: 'APPROVED' | 'REJECTED') => {
    if (!selectedReq || !user) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedReq.id,
          userId: user.id,
          status,
          notes: notes.trim() || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal memproses')
      }
      toast.success(status === 'APPROVED' ? 'Permintaan berhasil disetujui' : 'Permintaan ditolak')
      setDialogOpen(false)
      setSelectedReq(null)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <ApprovalsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Approval Permintaan</h1>
          <p className="text-slate-500 text-sm mt-1">Permintaan yang menunggu persetujuan Anda</p>
        </div>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-12">No</TableHead>
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead>Pemohon</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead className="min-w-48">Keperluan</TableHead>
                    <TableHead className="w-28 text-center">Jumlah Item</TableHead>
                    <TableHead className="w-20 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-slate-400">
                        <ClipboardCheck className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada permintaan menunggu persetujuan</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((record, idx) => (
                      <TableRow key={record.id} className="hover:bg-slate-50/50">
                        <TableCell className="text-slate-500 text-sm">{idx + 1}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-600">{record.requestNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(record.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-medium text-slate-900">{record.user.name}</TableCell>
                        <TableCell className="text-slate-600">{record.workUnit.name}</TableCell>
                        <TableCell className="text-slate-600 max-w-64 truncate">{record.purpose || '-'}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                            {record.details.length} item
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openApprovalDialog(record)}
                              title="Proses Approval"
                            >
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

      {/* Approval Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Approval: {selectedReq?.requestNo}</DialogTitle>
          </DialogHeader>
          {selectedReq && (
            <div className="space-y-4">
              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Permintaan</p>
                  <p className="font-mono font-semibold text-slate-900">{selectedReq.requestNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(selectedReq.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pemohon</p>
                  <p className="font-medium text-slate-900">{selectedReq.user.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Kerja</p>
                  <p className="font-medium text-slate-900">{selectedReq.workUnit.name}</p>
                </div>
                {selectedReq.purpose && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Keperluan</p>
                    <p className="font-medium text-slate-900">{selectedReq.purpose}</p>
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
                        <TableHead className="w-28 text-right">Jumlah</TableHead>
                        <TableHead className="w-28 text-right">Stok Tersedia</TableHead>
                        <TableHead className="w-24 text-center">Keterangan</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedReq.details.map((d, idx) => {
                        const isLowStock = d.item.currentStock < d.quantity
                        return (
                          <TableRow key={d.id}>
                            <TableCell className="text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-medium">
                              <span className="font-mono text-xs text-slate-500">{d.item.code}</span>
                              {' — '}
                              {d.item.name}
                            </TableCell>
                            <TableCell className="text-right font-semibold">{d.quantity}</TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant="secondary"
                                className={isLowStock ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}
                              >
                                {d.item.currentStock}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {isLowStock && (
                                <span className="inline-flex items-center gap-1 text-xs text-red-600">
                                  <AlertTriangle className="w-3 h-3" /> Stok kurang
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label>Catatan Approval</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tambahkan catatan (opsional)..."
                  className="mt-1.5"
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2 border-t">
                <Button
                  variant="destructive"
                  onClick={() => handleApproval('REJECTED')}
                  disabled={submitting}
                  className="gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  {submitting ? 'Memproses...' : 'Tolak'}
                </Button>
                <Button
                  onClick={() => handleApproval('APPROVED')}
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  {submitting ? 'Memproses...' : 'Setujui'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
