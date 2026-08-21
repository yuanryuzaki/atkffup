'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Search, FileText, ArrowDownCircle, ArrowUpCircle, Package,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface SelectOption {
  id: string
  label: string
}

interface StockCardEntry {
  date: string
  transactionType: string
  quantityIn: number
  quantityOut: number
  balance: number
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function StockCardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Card>
        <CardContent className="p-4">
          <Skeleton className="h-10 w-80 mb-4" />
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

export function StockCardPage() {
  const [items, setItems] = useState<SelectOption[]>([])
  const [selectedItemId, setSelectedItemId] = useState('')
  const [data, setData] = useState<StockCardEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [itemsLoading, setItemsLoading] = useState(true)

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=items')
      if (res.ok) setItems((await res.json()) ?? [])
    } catch {
      // silent
    } finally {
      setItemsLoading(false)
    }
  }, [])

  const fetchStockCard = useCallback(async () => {
    if (!selectedItemId) {
      setData([])
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/stock-card?itemId=${selectedItemId}`)
      if (!res.ok) throw new Error('Gagal memuat kartu stok')
      const json = await res.json()
      setData(Array.isArray(json.transactions) ? json.transactions : Array.isArray(json) ? json : [])
    } catch {
      toast.error('Gagal memuat kartu stok')
    } finally {
      setLoading(false)
    }
  }, [selectedItemId])

  useEffect(() => { fetchItems() }, [fetchItems])
  useEffect(() => { fetchStockCard() }, [fetchStockCard])

  const selectedItem = items.find((i) => i.id === selectedItemId)

  // ── Render ────────────────────────────────────────────────────────

  if (itemsLoading) return <StockCardSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Kartu Stok</h1>
        <p className="text-slate-500 text-sm mt-1">Lihat riwayat mutasi stok per barang</p>
      </motion.div>

      {/* Item Selector */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="w-full sm:w-80">
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih barang untuk melihat kartu stok" />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedItem && (
                <p className="text-sm text-slate-500">
                  Menampilkan kartu stok: <span className="font-medium text-slate-700">{selectedItem.label}</span>
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Table Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card>
          <CardContent className="p-4">
            {!selectedItemId ? (
              <div className="text-center py-16 text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-lg font-medium">Pilih Barang</p>
                <p className="text-sm mt-1">Pilih barang dari dropdown di atas untuk melihat kartu stok</p>
              </div>
            ) : loading ? (
              <div className="space-y-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="w-28">Tanggal</TableHead>
                      <TableHead className="w-40">Jenis Transaksi</TableHead>
                      <TableHead className="w-24 text-right">Masuk</TableHead>
                      <TableHead className="w-24 text-right">Keluar</TableHead>
                      <TableHead className="w-28 text-right">Saldo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12 text-slate-400">
                          <Package className="w-10 h-10 mx-auto mb-2 opacity-40" />
                          <p>Belum ada riwayat mutasi stok untuk barang ini</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.map((entry, idx) => (
                        <TableRow key={idx} className="hover:bg-slate-50/50">
                          <TableCell className="text-slate-700">
                            {entry.date ? (() => { try { return format(new Date(entry.date), 'dd/MM/yyyy') } catch { return entry.date } })() : '-'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {entry.quantityIn > 0 ? (
                                <ArrowDownCircle className="w-4 h-4 text-emerald-500" />
                              ) : entry.quantityOut > 0 ? (
                                <ArrowUpCircle className="w-4 h-4 text-red-500" />
                              ) : (
                                <span className="w-4 h-4" />
                              )}
                              <span className="text-slate-900 font-medium">{entry.transactionType}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.quantityIn > 0 ? (
                              <span className="text-emerald-600 font-medium">+{entry.quantityIn}</span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {entry.quantityOut > 0 ? (
                              <span className="text-red-600 font-medium">-{entry.quantityOut}</span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-slate-900">{entry.balance}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
