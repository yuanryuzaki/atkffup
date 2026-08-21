'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  Plus, Search, Pencil, Trash2, Shield, Users, CheckSquare, Square,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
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

// ── Types ────────────────────────────────────────────────────────────────

interface Permission {
  id: string
  name: string
  displayName: string
  module: string
}

interface RoleItem {
  id: string
  name: string
  displayName: string
  description?: string
  createdAt: string
  updatedAt: string
  userCount: number
  permissionCount: number
  permissions: Permission[]
}

interface FormData {
  name: string
  displayName: string
  description: string
  permissionIds: string[]
}

// ── Helpers ──────────────────────────────────────────────────────────────

const fadeUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }

const emptyForm: FormData = {
  name: '',
  displayName: '',
  description: '',
  permissionIds: [],
}

// ── Skeleton ─────────────────────────────────────────────────────────────

function RolesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-10 flex-1 max-w-md" />
        <Skeleton className="h-10 w-36" />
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

export function RolesPage() {
  const [data, setData] = useState<RoleItem[]>([])
  const [allPermissions, setAllPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<RoleItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // ── Data Fetching ──────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/roles')
      if (!res.ok) throw new Error('Gagal memuat data')
      const json = await res.json()
      setData(json.data ?? [])
      setAllPermissions(json.allPermissions ?? [])
    } catch {
      toast.error('Gagal memuat data role')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Grouped Permissions ────────────────────────────────────────────

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {}
    for (const p of allPermissions) {
      if (!groups[p.module]) groups[p.module] = []
      groups[p.module].push(p)
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b))
  }, [allPermissions])

  // ── Filtered data ──────────────────────────────────────────────────

  const filteredData = useMemo(() => {
    if (!search.trim()) return data
    const q = search.toLowerCase()
    return data.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.displayName.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q),
    )
  }, [data, search])

  // ── Permission toggle helpers ──────────────────────────────────────

  const togglePermission = (permissionId: string) => {
    setForm((prev) => {
      const exists = prev.permissionIds.includes(permissionId)
      return {
        ...prev,
        permissionIds: exists
          ? prev.permissionIds.filter((id) => id !== permissionId)
          : [...prev.permissionIds, permissionId],
      }
    })
  }

  const toggleModule = (modulePermissions: Permission[]) => {
    const allSelected = modulePermissions.every((p) =>
      form.permissionIds.includes(p.id),
    )
    if (allSelected) {
      // Deselect all in this module
      const ids = new Set(modulePermissions.map((p) => p.id))
      setForm((prev) => ({
        ...prev,
        permissionIds: prev.permissionIds.filter((id) => !ids.has(id)),
      }))
    } else {
      // Select all in this module
      const existingIds = new Set(form.permissionIds)
      const newIds = modulePermissions
        .filter((p) => !existingIds.has(p.id))
        .map((p) => p.id)
      setForm((prev) => ({
        ...prev,
        permissionIds: [...prev.permissionIds, ...newIds],
      }))
    }
  }

  const isModuleFullySelected = (modulePermissions: Permission[]) =>
    modulePermissions.every((p) => form.permissionIds.includes(p.id))

  const isModulePartiallySelected = (modulePermissions: Permission[]) => {
    const count = modulePermissions.filter((p) => form.permissionIds.includes(p.id)).length
    return count > 0 && count < modulePermissions.length
  }

  // ── CRUD Handlers ──────────────────────────────────────────────────

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (role: RoleItem) => {
    setEditingId(role.id)
    setForm({
      name: role.name,
      displayName: role.displayName,
      description: role.description ?? '',
      permissionIds: role.permissions.map((p) => p.id),
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nama role wajib diisi'); return }
    if (!form.displayName.trim()) { toast.error('Nama tampilan wajib diisi'); return }

    setSaving(true)
    try {
      const url = editingId ? `/api/roles/${editingId}` : '/api/roles'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          displayName: form.displayName,
          description: form.description || null,
          permissionIds: form.permissionIds,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menyimpan')
      }
      toast.success(editingId ? 'Role berhasil diperbarui' : 'Role berhasil ditambahkan')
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
      const res = await fetch(`/api/roles/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Gagal menghapus')
      }
      toast.success('Role berhasil dihapus')
      setDeleteTarget(null)
      fetchData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus role')
    } finally {
      setDeleting(false)
    }
  }

  // ── Render ─────────────────────────────────────────────────────────

  if (loading) return <RolesSkeleton />

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manajemen Role</h1>
            <p className="text-slate-500 text-sm mt-1">Kelola role dan hak akses pengguna sistem ATK</p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" />Tambah Role
          </Button>
        </div>
      </motion.div>

      {/* Search */}
      <motion.div {...fadeUp} transition={{ duration: 0.4, delay: 0.05 }}>
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Cari nama role..."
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
                    <TableHead className="w-44">Nama</TableHead>
                    <TableHead className="w-48">Nama Tampilan</TableHead>
                    <TableHead className="w-52">Deskripsi</TableHead>
                    <TableHead className="w-28 text-center">Pengguna</TableHead>
                    <TableHead className="w-32 text-center">Permission</TableHead>
                    <TableHead className="w-40">Dibuat</TableHead>
                    <TableHead className="w-24">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                        <Shield className="w-10 h-10 mx-auto mb-2 opacity-40" />
                        <p>{search ? 'Tidak ada role yang cocok' : 'Belum ada data role'}</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredData.map((role) => (
                      <TableRow key={role.id} className="hover:bg-slate-50/50">
                        <TableCell className="font-mono text-sm font-medium text-slate-900">
                          {role.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="bg-teal-100 text-teal-700 font-medium">
                            {role.displayName}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-600 text-sm max-w-[200px] truncate">
                          {role.description || '-'}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="inline-flex items-center gap-1 text-sm text-slate-600">
                            <Users className="w-3.5 h-3.5" />
                            {role.userCount}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
                            {role.permissionCount} akses
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {format(new Date(role.createdAt), 'dd/MM/yyyy', { locale: idLocale })}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(role)}>
                              <Pencil className="w-4 h-4 text-slate-500" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteTarget(role)}>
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
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Role' : 'Tambah Role Baru'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2 overflow-y-auto flex-1 pr-1 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="role-name">Nama Role *</Label>
                <Input
                  id="role-name"
                  placeholder="contoh: ADMIN"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value.replace(/\s/g, '_').toUpperCase() })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role-display">Nama Tampilan *</Label>
                <Input
                  id="role-display"
                  placeholder="contoh: Administrator"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-desc">Deskripsi</Label>
              <Input
                id="role-desc"
                placeholder="Deskripsi singkat tentang role ini"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            {/* Permissions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Hak Akses</Label>
                <span className="text-xs text-slate-400">
                  {form.permissionIds.length} dipilih
                </span>
              </div>

              <div className="border rounded-lg divide-y max-h-64 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
                {groupedPermissions.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-sm">
                    Belum ada data permission
                  </div>
                ) : (
                  groupedPermissions.map(([module, perms]) => {
                    const allSelected = isModuleFullySelected(perms)
                    const partialSelected = isModulePartiallySelected(perms)
                    return (
                      <div key={module} className="p-3">
                        <button
                          type="button"
                          className="flex items-center gap-2 w-full text-left hover:bg-slate-50 rounded-md px-1 py-0.5 -mx-1 transition-colors"
                          onClick={() => toggleModule(perms)}
                        >
                          <div className="flex-shrink-0">
                            {allSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : partialSelected ? (
                              <div className="w-4 h-4 rounded border-2 border-emerald-400 bg-emerald-50 flex items-center justify-center">
                                <div className="w-2 h-0.5 bg-emerald-600 rounded-full" />
                              </div>
                            ) : (
                              <Square className="w-4 h-4 text-slate-300" />
                            )}
                          </div>
                          <span className="text-sm font-semibold text-slate-700">{module}</span>
                          <span className="text-xs text-slate-400 ml-auto">
                            {perms.filter((p) => form.permissionIds.includes(p.id)).length}/{perms.length}
                          </span>
                        </button>
                        <div className="ml-6 mt-1 space-y-1">
                          {perms.map((perm) => (
                            <label
                              key={perm.id}
                              className="flex items-center gap-2 py-0.5 px-1 -mx-1 rounded-md hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <Checkbox
                                checked={form.permissionIds.includes(perm.id)}
                                onCheckedChange={() => togglePermission(perm.id)}
                                className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                              />
                              <span className="text-sm text-slate-600">{perm.displayName}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t mt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Menyimpan...' : editingId ? 'Perbarui' : 'Simpan'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Role?</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus role{' '}
              <strong className="text-slate-900">{deleteTarget?.displayName}</strong>?{' '}
              {deleteTarget && deleteTarget.userCount > 0 && (
                <span className="text-red-600 font-medium">
                  Role ini masih digunakan oleh {deleteTarget.userCount} pengguna dan tidak dapat dihapus.
                </span>
              )}
              {(!deleteTarget || deleteTarget.userCount === 0) && (
                'Tindakan ini tidak dapat dibatalkan.'
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting || (deleteTarget ? deleteTarget.userCount > 0 : false)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
