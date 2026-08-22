'use client'

import { useState, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Download,
  Upload,
  RotateCcw,
  Database,
  ShieldCheck,
  AlertTriangle,
  FileJson,
  CheckCircle2,
  Loader2,
  Clock,
  HardDrive,
} from 'lucide-react'
import { toast } from 'sonner'

interface BackupSummary {
  totalRecords: number
  tables: { table: string; records: number }[]
}

export function DatabaseManagementPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [backingUp, setBackingUp] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [backupSummary, setBackupSummary] = useState<BackupSummary | null>(null)
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null)

  const handleBackup = async () => {
    setBackingUp(true)
    setBackupSummary(null)
    try {
      const res = await fetch('/api/database/backup', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Gagal membuat backup')
        return
      }

      // Set summary
      setBackupSummary(data.summary)
      setLastBackupTime(new Date().toLocaleString('id-ID'))

      // Trigger download
      const blob = new Blob([JSON.stringify(data.backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `simpatik-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success(`Backup berhasil! ${data.summary.totalRecords} record tersimpan.`)
    } catch {
      toast.error('Terjadi kesalahan saat backup')
    } finally {
      setBackingUp(false)
    }
  }

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.json')) {
      toast.error('Format file harus .json')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    setRestoring(true)
    try {
      const text = await file.text()
      const backupData = JSON.parse(text)

      if (!backupData?.data) {
        toast.error('Format file backup tidak valid')
        return
      }

      const res = await fetch('/api/database/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupData),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Gagal restore database')
        return
      }

      const detailMsg = data.details
        ?.filter((d: { inserted: number }) => d.inserted > 0)
        .map((d: { table: string; inserted: number }) => `${d.table}: ${d.inserted}`)
        .join(', ') || 'Tidak ada record'

      toast.success(`${data.message} (${detailMsg})`)
    } catch {
      toast.error('File backup tidak dapat dibaca')
    } finally {
      setRestoring(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleReset = async () => {
    setResetting(true)
    try {
      const res = await fetch('/api/database/reset', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Gagal reset database')
        return
      }
      toast.success(`${data.message} (${data.userCount} user tetap tersimpan)`)
      setBackupSummary(null)
      setLastBackupTime(null)
    } catch {
      toast.error('Terjadi kesalahan saat reset')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Backup & Restore Database</h1>
        <p className="text-muted-foreground mt-1">
          Kelola backup, restore, dan reset data aplikasi. Data pengguna (User, Role, Permission) tidak akan terpengaruh.
        </p>
      </div>

      {/* Info Banner */}
      <Card className="border-emerald-200 bg-emerald-50/50">
        <CardContent className="flex items-start gap-3 py-4">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-emerald-800">Data Pengguna Terlindungi</p>
            <p className="text-xs text-emerald-700 mt-0.5">
              Semua operasi backup, restore, dan reset tidak akan mempengaruhi data pengguna, role, dan permission.
              Akun Anda dan seluruh pengguna lainnya tetap aman.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Backup Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Download className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-base">Backup Database</CardTitle>
                <CardDescription className="text-xs">Ekspor seluruh data ke file JSON</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Membuat salinan seluruh data master, transaksi stok, permintaan, distribusi, dan laporan ke dalam satu file backup.
            </p>
            {lastBackupTime && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                <span>Terakhir: {lastBackupTime}</span>
              </div>
            )}
            {backupSummary && (
              <div className="bg-muted/50 rounded-lg p-3 space-y-1.5">
                <p className="text-xs font-medium">Ringkasan Backup Terakhir:</p>
                <p className="text-xs text-muted-foreground">Total: {backupSummary.totalRecords} record</p>
                <div className="max-h-28 overflow-y-auto space-y-0.5">
                  {backupSummary.tables.map((t) => (
                    <div key={t.table} className="flex justify-between text-xs">
                      <span className="text-muted-foreground capitalize">{t.table.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="font-medium">{t.records}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Button
              onClick={handleBackup}
              disabled={backingUp}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {backingUp ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Membuat Backup...</>
              ) : (
                <><Download className="w-4 h-4 mr-2" /> Buat Backup Sekarang</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Restore Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Upload className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-base">Restore Database</CardTitle>
                <CardDescription className="text-xs">Impor data dari file backup</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Mengembalikan data dari file backup JSON yang sebelumnya dibuat. Data yang ada saat ini akan digantikan.
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  <strong>Perhatian:</strong> Data master, transaksi, dan laporan saat ini akan <strong>dihapus dan digantikan</strong> dengan data dari file backup.
                </p>
              </div>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full border-amber-300 text-amber-700 hover:bg-amber-50" disabled={restoring}>
                  {restoring ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memulihkan...</>
                  ) : (
                    <><Upload className="w-4 h-4 mr-2" /> Pilih File Backup</>
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Konfirmasi Restore</AlertDialogTitle>
                  <AlertDialogDescription>
                    Data yang ada saat ini akan digantikan dengan data dari file backup. Data pengguna tidak akan terpengaruh. Lanjutkan?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={() => fileInputRef.current?.click()} className="bg-amber-600 hover:bg-amber-700">
                    Lanjutkan Restore
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleRestore}
            />
          </CardContent>
        </Card>

        {/* Reset Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <CardTitle className="text-base">Reset Database</CardTitle>
                <CardDescription className="text-xs">Hapus semua data kecuali pengguna</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Menghapus seluruh data master barang, transaksi stok, permintaan, distribusi, dan laporan. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700">
                  <strong>Bahaya:</strong> Semua data akan dihapus secara permanen kecuali User, Role, dan Permission. Pastikan Anda sudah membuat backup sebelum melanjutkan.
                </p>
              </div>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full border-red-300 text-red-700 hover:bg-red-50" disabled={resetting}>
                  {resetting ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Mereset...</>
                  ) : (
                    <><RotateCcw className="w-4 h-4 mr-2" /> Reset Database</>
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Konfirmasi Reset Database</AlertDialogTitle>
                  <AlertDialogDescription asChild>
                    <div className="space-y-3">
                      <p>
                        Anda akan menghapus <strong>SELURUH data</strong> kecuali data pengguna (User, Role, Permission).
                      </p>
                      <p className="font-medium text-red-600">
                        Data yang dihapus: Master Barang, Stok, Transaksi, Permintaan, Distribusi, Laporan, Notifikasi, dan Audit Log.
                      </p>
                      <p>Tindakan ini <strong>tidak dapat dibatalkan</strong>. Pastikan Anda sudah membuat backup!</p>
                    </div>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset} className="bg-red-600 hover:bg-red-700">
                    Ya, Reset Database
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>

      {/* What's Included / Excluded */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detail Operasi Database</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Data yang Dikelola (Backup/Restore/Reset)
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  'Unit Kerja', 'Kategori', 'Satuan', 'Supplier',
                  'Data Barang', 'Harga Barang', 'Stok & Transaksi',
                  'Barang Masuk', 'Permintaan ATK', 'Approval',
                  'Distribusi', 'Stock Opname', 'Notifikasi', 'Audit Log', 'Pengaturan Aplikasi',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileJson className="w-3 h-3 text-emerald-400" />{item}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-500" />
                Data yang Dilindungi (Tidak Tersentuh)
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {['User / Pengguna', 'Role', 'Permission', 'Role-Permission Mapping'].map((item) => (
                  <div key={item} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldCheck className="w-3 h-3 text-blue-400" />{item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
