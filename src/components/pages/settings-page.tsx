'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { refreshAppSettings } from '@/lib/store'
import { Settings, Save, ImageIcon, Building2, Code, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'

// ── Types ────────────────────────────────────────────────────────────────

interface AppSettings {
  id: string
  appName: string
  institutionName: string
  logoUrl: string
  version: string
  developer: string
}

// ── Animation ────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

// ── Skeleton ─────────────────────────────────────────────────────────────

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid gap-6">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i}>
            <CardHeader><Skeleton className="h-6 w-40" /></CardHeader>
            <CardContent className="space-y-4">
              {Array.from({ length: 3 }).map((_, j) => (
                <div key={j} className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<AppSettings>({
    id: '',
    appName: '',
    institutionName: '',
    logoUrl: '',
    version: '',
    developer: '',
  })

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      if (res.ok) {
        const data = await res.json()
        setForm(data)
      }
    } catch {
      toast.error('Gagal memuat pengaturan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const handleSave = async () => {
    if (!form.appName.trim()) {
      toast.error('Nama Aplikasi wajib diisi')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast.success('Pengaturan berhasil disimpan')
      refreshAppSettings()
      fetchSettings()
    } catch {
      toast.error('Gagal menyimpan pengaturan')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <SettingsSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Setting Aplikasi</h1>
            <p className="text-slate-500 text-sm mt-1">Konfigurasi identitas dan informasi aplikasi</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </Button>
        </div>
      </motion.div>

      {/* Preview Card */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Info className="w-4 h-4 text-emerald-600" />
              Preview Header Aplikasi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 p-4 bg-slate-900 rounded-xl max-w-md">
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt="Logo"
                  className="w-10 h-10 rounded-lg object-contain bg-white"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
                  <Settings className="w-5 h-5 text-white" />
                </div>
              )}
              <div className="overflow-hidden">
                <p className="font-bold text-white text-lg truncate">
                  {form.appName || 'SIMPATIK'}
                </p>
                {form.institutionName && (
                  <p className="text-slate-400 text-xs truncate">{form.institutionName}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Settings Form */}
      <div className="grid gap-6">
        {/* Identitas Aplikasi */}
        <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-600" />
                Identitas Aplikasi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="app-name">Nama Aplikasi <span className="text-red-500">*</span></Label>
                  <Input
                    id="app-name"
                    placeholder="Contoh: SIMPATIK"
                    value={form.appName}
                    onChange={(e) => setForm({ ...form, appName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="inst-name">Nama Instansi <span className="text-red-500">*</span></Label>
                  <Input
                    id="inst-name"
                    placeholder="Contoh: Universitas Negeri Jakarta"
                    value={form.institutionName}
                    onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Logo */}
        <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.15 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                Logo Instansi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="logo-url">URL Logo</Label>
                <Input
                  id="logo-url"
                  placeholder="https://contoh.com/logo.png"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                />
                <p className="text-xs text-slate-400">
                  Masukkan URL gambar logo instansi. Format yang didukung: PNG, JPG, SVG.
                </p>
              </div>
              {form.logoUrl && (
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                  <img
                    src={form.logoUrl}
                    alt="Logo Preview"
                    className="w-16 h-16 rounded-lg object-contain bg-white border border-slate-200"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-700">Preview Logo</p>
                    <p className="text-xs text-slate-400 mt-0.5 break-all">{form.logoUrl}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Informasi Teknis */}
        <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.2 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-600" />
                Informasi Teknis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="version">Versi Aplikasi</Label>
                  <Input
                    id="version"
                    placeholder="Contoh: 1.0.0"
                    value={form.version}
                    onChange={(e) => setForm({ ...form, version: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="developer">Developer</Label>
                  <Input
                    id="developer"
                    placeholder="Contoh: Tim IT Universitas"
                    value={form.developer}
                    onChange={(e) => setForm({ ...form, developer: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Bottom Save */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.25 }}>
        <Separator className="mb-4" />
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={fetchSettings}>
            Reset
          </Button>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
