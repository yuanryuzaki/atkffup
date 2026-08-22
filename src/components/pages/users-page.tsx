'use client'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import {
  Plus, Search, Pencil, Trash2, Users, ShieldCheck, ShieldX,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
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
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ── Types ────────────────────────────────────────────────────────────────

interface UserItem {
  id: string
  name: string
  email: string
  nip?: string
  phone?: string
  roleId: string
  roleName: string
  workUnitId?: string
  workUnitName?: string
  isActive: boolean
  lastLogin?: string
  createdAt: string
}

interface SelectOption {
  id: string
  label: string
}

interface FormData {
  name: string
  email: string
  password: string
  nip: string
  phone: string
  roleId: string
  workUnitId: string
}

// ── Helpers ──────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

const emptyForm: FormData = {
  name: '', email: '', password: '', nip: '', phone: '', roleId: '', workUnitId: '',
}

// ── Skeleton ─────────────────────────────────────────────────────────────

function UsersSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 w-32" />
      </div>
      <Card>
        <CardContent className="p-4">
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

export function UsersPage() {
  const [data, setData] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Select options
  const [roles, setRoles] = useState<SelectOption[]>([])
  const [workunits, setWorkunits] = useState<SelectOption[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      const res = await fetch(`/api/users?${params.toString()}`)
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      const raw = json.data ?? json
      const mapped: UserItem[] = (Array.isArray(raw) ? raw : []).map((u: any) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        nip: u.nip ?? null,
        phone: u.phone ?? null,
        roleId: u.role?.id ?? u.roleId ?? '',
        roleName: u.role?.displayName ?? u.role?.name ?? u.roleName ?? '-',
        workUnitId: u.workUnit?.id ?? u.workUnitId ?? '',
        workUnitName: u.workUnit?.name ?? u.workUnitName ?? '-',
        isActive: u.isActive ?? true,
        lastLogin: u.lastLoginAt ?? u.lastLogin ?? null,
        createdAt: u.createdAt,
      }))
      setData(mapped)
    } catch {
      toast.error('Gagal memuat data pengguna')
    } finally {
      setLoading(false)
    }
  }, [search])

  const fetchRoles = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=roles')
      if (res.ok) setRoles((await res.json()) ?? [])
    } catch { /* silent */ }
  }, [])

  const fetchWorkunits = useCallback(async () => {
    try {
      const res = await fetch('/api/select-options?type=workunits')
      if (res.ok) setWorkunits((await res.json()) ?? [])
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { fetchRoles() }, [fetchRoles])
  useEffect(() => { fetchWorkunits() }, [fetchWorkunits])

  // ── CRUD Handlers ────────────────────────────────────────────────

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (user: UserItem) => {
    setEditingId(user.id)
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      nip: user.nip ?? '',
      phone: user.phone ?? '',
      roleId: user.roleId,
      workUnitId: user.workUnitId ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nama wajib diisi'); return }
    if (!form.email.trim()) { toast.error('Email wajib diisi'); return }
    if (!editingId && (!form.password || form.password.length < 6)) {
      toast.error('Password minimal 6 karakter'); return
    }
    if (!form.roleId) { toast.error('Role wajib dipilih'); return }

    setSaving(true)
    try {
      const url = editingId ? `/api/users/${editingId}` : '/api/users'
      const method = editingId ? 'PUT' : 'POST'
      const body: Record<string, string> = {
        name: form.name,
        email: form.email,
        nip: form.nip,
        phone: form.phone,
        roleId: form.roleId,
        workUnitId: form.workUnitId,
      }
      if (!editingId) body.password = form.password
      else if (form.password) body.password = form.password

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success(editingId ? 'Pengguna berhasil diperbarui' : 'Pengguna berhasil ditambahkan')
      setDialogOpen(false)
      fetchData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      toast.success('Pengguna berhasil dihapus')
      setDeleteTarget(null)
      fetchData()
    } catch {
      toast.error('Gagal menghapus pengguna')
    } finally {
      setDeleting(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────

  if (loading) return <UsersSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manajemen Pengguna</h1>
            <p className="text-slate-500 text-sm mt-1">Kelola akun pengguna sistem ATK</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />Tambah Pengguna
          </Button>
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Cari nama, email, atau NIP..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.1 }}>
        <Card>
          <CardContent className="p-4">
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-48">Nama</TableHead>
                    <TableHead className="w-56">Email</TableHead>
                    <TableHead className="w-32">NIP</TableHead>
                    <TableHead className="w-36">Role</TableHead>
                    <TableHead className="w-40">Unit Kerja</TableHead>
                    <TableHead className="w-24">Status</TableHead>
                    <TableHead className="w-36">Terakhir Login</TableHead>
                    <TableHead className="w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-slate-400">
                        <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>Tidak ada data pengguna</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.map((user) => (
                      <TableRow key={user.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-medium text-slate-900">{user.name}</TableCell>
                        <TableCell className="text-slate-600">{user.email}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-600">{user.nip ?? '-'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                            {user.roleName ?? '-'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-600">{user.workUnitName ?? '-'}</TableCell>
                        <TableCell>
                          {user.isActive ? (
                            <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 gap-1">
                              <ShieldCheck className="w-3 h-3" />Aktif
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-slate-100 text-slate-500 gap-1">
                              <ShieldX className="w-3 h-3" />Nonaktif
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {user.lastLogin ? format(new Date(user.lastLogin), 'dd/MM/yyyy HH:mm') : '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(user)}>
                              <Pencil className="w-4 h-4 text-slate-500" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteTarget(user)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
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

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="user-name">Nama *</Label>
                <Input
                  id="user-name"
                  placeholder="Nama lengkap"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-email">Email *</Label>
                <Input
                  id="user-email"
                  type="email"
                  placeholder="email@contoh.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-nip">NIP</Label>
                <Input
                  id="user-nip"
                  placeholder="Nomor Induk Pegawai"
                  value={form.nip}
                  onChange={(e) => setForm({ ...form, nip: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-phone">Telepon</Label>
                <Input
                  id="user-phone"
                  placeholder="08xxxxxxxxxx"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-role">Role *</Label>
                <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v })}>
                  <SelectTrigger id="user-role">
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-workunit">Unit Kerja</Label>
                <Select value={form.workUnitId} onValueChange={(v) => setForm({ ...form, workUnitId: v })}>
                  <SelectTrigger id="user-workunit">
                    <SelectValue placeholder="Pilih unit kerja" />
                  </SelectTrigger>
                  <SelectContent>
                    {workunits.map((w) => (
                      <SelectItem key={w.id} value={w.id}>{w.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Password field — only for create */}
            {!editingId && (
              <div className="space-y-2">
                <Label htmlFor="user-password">Password (minimal 6 karakter) *</Label>
                <Input
                  id="user-password"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? 'Menyimpan...' : editingId ? 'Perbarui' : 'Simpan'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Pengguna?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus pengguna <strong>{deleteTarget?.name}</strong>? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-red-600 hover:bg-red-700">
              {deleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
