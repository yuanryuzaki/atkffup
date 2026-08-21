'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { Send, Eye, PackageOpen, AlertTriangle, History } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { useAppStore } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

interface ApprovedRequest {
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
    approvedQty: number
    item: {
      id: string
      name: string
      code: string
      currentStock: number
      unit?: { name: string }
    }
  }[]
}

interface DistributionRecord {
  id: string
  distributionNo: string
  date: string
  notes?: string
  request: {
    requestNo: string
    user: { name: string }
  }
  user: { id: string; name: string }
  workUnit: { id: string; name: string }
  details: {
    id: string
    item: { name: string; code: string; unit?: { name: string } }
    requestedQty: number
    approvedQty: number
    givenQty: number
  }[]
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function DistributionsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Card>
        <CardHeader className="pb-3"><Skeleton className="h-6 w-64" /></CardHeader>
        <CardContent className="p-0">
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-3"><Skeleton className="h-6 w-48" /></CardHeader>
        <CardContent className="p-0">
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function DistributionsPage() {
  const { user } = useAppStore()
  const [approvedRequests, setApprovedRequests] = useState<ApprovedRequest[]>([])
  const [distributions, setDistributions] = useState<DistributionRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Distribution dialog
  const [distOpen, setDistOpen] = useState(false)
  const [selectedReq, setSelectedReq] = useState<ApprovedRequest | null>(null)
  const [givenQtyMap, setGivenQtyMap] = useState<Record<string, number>>({})
  const [distNotes, setDistNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // View dialog
  const [viewOpen, setViewOpen] = useState(false)
  const [viewData, setViewData] = useState<DistributionRecord | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [reqRes, distRes] = await Promise.all([
        fetch('/api/requests?status=DISETUJUI'),
        fetch('/api/distributions'),
      ])
      const reqJson = reqRes.ok ? await reqRes.json() : []
      const distJson = distRes.ok ? await distRes.json() : { data: [] }
      setApprovedRequests(reqJson.data ?? reqJson)
      setDistributions(distJson.data ?? distJson)
    } catch {
      toast.error('Gagal memuat data distribusi')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Open Distribution Dialog ───────────────────────────────────────

  const openDistDialog = (req: ApprovedRequest) => {
    setSelectedReq(req)
    const map: Record<string, number> = {}
    req.details.forEach((d) => {
      const maxQty = Math.min(d.approvedQty, d.item.currentStock)
      map[d.item.id] = maxQty
    })
    setGivenQtyMap(map)
    setDistNotes('')
    setDistOpen(true)
  }

  const updateGivenQty = (itemId: string, value: number) => {
    setGivenQtyMap({ ...givenQtyMap, [itemId]: value })
  }

  // ── Save Distribution ─────────────────────────────────────────────

  const handleSaveDistribution = async () => {
    if (!selectedReq || !user) return

    // Validation
    for (const d of selectedReq.details) {
      const given = givenQtyMap[d.item.id] || 0
      const maxAllowed = Math.min(d.approvedQty, d.item.currentStock)
      if (given > maxAllowed) {
        toast.error(`Jumlah diberikan untuk ${d.item.name} melebihi batas (${maxAllowed})`)
        return
      }
    }

    const anyGiven = Object.values(givenQtyMap).some((v) => v > 0)
    if (!anyGiven) {
      toast.error('Isi minimal 1 barang dengan jumlah > 0')
      return
    }

    setSubmitting(true)
    try {
      const details = selectedReq.details.map((d) => ({
        itemId: d.item.id,
        requestedQty: d.quantity,
        approvedQty: d.approvedQty,
        givenQty: givenQtyMap[d.item.id] || 0,
      }))

      const res = await fetch('/api/distributions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedReq.id,
          userId: user.id,
          workUnitId: selectedReq.workUnit.id,
          details,
          notes: distNotes.trim() || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal mendistribusikan')
      }
      toast.success('Distribusi berhasil disimpan')
      setDistOpen(false)
      setSelectedReq(null)
      fetchData()
    } catch (e: any) {
      toast.error(e.message || 'Terjadi kesalahan')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <DistributionsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Distribusi ATK</h1>
          <p className="text-slate-500 text-sm mt-1">Distribusikan barang yang telah disetujui kepada pemohon</p>
        </div>
      </motion.div>

      {/* Approved Requests Table */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-600" />
              Permintaan Disetujui (Siap Distribusi)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="max-h-[calc(50vh-100px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead>Pemohon</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                    <TableHead className="w-28 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvedRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-slate-400">
                        <PackageOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada permintaan siap distribusi</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    approvedRequests.map((r) => (
                      <TableRow key={r.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{r.requestNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(r.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-medium text-slate-900">{r.user.name}</TableCell>
                        <TableCell className="text-slate-600">{r.workUnit.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                            Disetujui
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                            onClick={() => openDistDialog(r)}
                          >
                            <Send className="w-3.5 h-3.5" /> Distribusi
                          </Button>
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

      {/* Past Distributions */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              Riwayat Distribusi
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="max-h-[calc(50vh-100px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-40">No Distribusi</TableHead>
                    <TableHead className="w-28">Tanggal</TableHead>
                    <TableHead className="w-40">No Permintaan</TableHead>
                    <TableHead>Pemohon</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Petugas</TableHead>
                    <TableHead className="w-20 text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {distributions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-slate-400">
                        <PackageOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p>Belum ada distribusi</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    distributions.map((d) => (
                      <TableRow key={d.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-xs text-slate-600">{d.distributionNo}</TableCell>
                        <TableCell className="text-slate-700">{format(new Date(d.date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-600">{d.request.requestNo}</TableCell>
                        <TableCell className="font-medium text-slate-900">{d.request.user.name}</TableCell>
                        <TableCell className="text-slate-600">{d.workUnit.name}</TableCell>
                        <TableCell className="text-slate-600">{d.user.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setViewData(d); setViewOpen(true) }}>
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

      {/* Distribution Dialog */}
      <Dialog open={distOpen} onOpenChange={setDistOpen}>
        <DialogContent className="w-auto min-w-[95vw] sm:min-w-[90vw] lg:min-w-[800px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Distribusi: {selectedReq?.requestNo}</DialogTitle>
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
                  <p className="text-xs text-slate-500">Tanggal Permintaan</p>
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
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Detail Barang</h4>
                <div className="max-h-[50vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Nama Barang</TableHead>
                        <TableHead className="w-32 text-right">Diminta</TableHead>
                        <TableHead className="w-32 text-right">Disetujui</TableHead>
                        <TableHead className="w-40 text-right">Diberikan</TableHead>
                        <TableHead className="w-32 text-right">Stok Tersedia</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedReq.details.map((d, idx) => {
                        const given = givenQtyMap[d.item.id] || 0
                        const maxAllowed = Math.min(d.approvedQty, d.item.currentStock)
                        const isOver = given > maxAllowed
                        const isInsufficient = d.item.currentStock < d.approvedQty
                        return (
                          <TableRow key={d.id}>
                            <TableCell className="text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-medium">
                              <span className="font-mono text-xs text-slate-500">{d.item.code}</span>
                              {' — '}
                              {d.item.name}
                            </TableCell>
                            <TableCell className="text-right">{d.quantity}</TableCell>
                            <TableCell className="text-right">{d.approvedQty}</TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min={0}
                                value={given || ''}
                                onChange={(e) => updateGivenQty(d.item.id, Number(e.target.value))}
                                className={`w-full h-8 text-right ${isOver ? 'border-red-500 bg-red-50' : ''}`}
                              />
                              {isOver && (
                                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" /> Max: {maxAllowed}
                                </p>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant="secondary"
                                className={isInsufficient ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}
                              >
                                {d.item.currentStock}
                              </Badge>
                              {isInsufficient && (
                                <p className="text-xs text-red-600 mt-1">Stok tidak cukup</p>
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
                <Label>Catatan Distribusi</Label>
                <Textarea
                  value={distNotes}
                  onChange={(e) => setDistNotes(e.target.value)}
                  placeholder="Catatan tambahan (opsional)..."
                  className="mt-1.5"
                  rows={2}
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2 border-t">
                <Button variant="outline" onClick={() => setDistOpen(false)}>Batal</Button>
                <Button
                  onClick={handleSaveDistribution}
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 gap-2"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Menyimpan...' : 'Simpan Distribusi'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* View Distribution Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="w-auto min-w-[95vw] sm:min-w-[90vw] lg:min-w-[700px] max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewData?.distributionNo}</DialogTitle>
          </DialogHeader>
          {viewData && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-slate-500">No Distribusi</p>
                  <p className="font-mono font-semibold text-slate-900">{viewData.distributionNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tanggal</p>
                  <p className="font-medium text-slate-900">{format(new Date(viewData.date), 'dd MMMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">No Permintaan</p>
                  <p className="font-mono text-slate-600">{viewData.request.requestNo}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Pemohon</p>
                  <p className="font-medium text-slate-900">{viewData.request.user.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Unit Kerja</p>
                  <p className="font-medium text-slate-900">{viewData.workUnit.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Petugas</p>
                  <p className="font-medium text-slate-900">{viewData.user.name}</p>
                </div>
                {viewData.notes && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-500">Catatan</p>
                    <p className="font-medium text-slate-900">{viewData.notes}</p>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Detail Barang</h4>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="w-8">#</TableHead>
                      <TableHead>Nama Barang</TableHead>
                      <TableHead className="w-28 text-right">Diminta</TableHead>
                      <TableHead className="w-28 text-right">Disetujui</TableHead>
                      <TableHead className="w-28 text-right">Diberikan</TableHead>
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
                        </TableCell>
                        <TableCell className="text-right">{d.requestedQty}</TableCell>
                        <TableCell className="text-right">{d.approvedQty}</TableCell>
                        <TableCell className="text-right font-semibold">{d.givenQty}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
