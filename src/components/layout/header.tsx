'use client'

import { useAppStore, type PageKey } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Bell, Menu, Search, LogOut, User } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { useEffect, useState } from 'react'

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: 'Dashboard',
  items: 'Data Barang',
  categories: 'Kategori Barang',
  units: 'Satuan Barang',
  suppliers: 'Supplier',
  workunits: 'Unit Kerja',
  stock: 'Monitoring Stok',
  'stock-in': 'Barang Masuk',
  'stock-out': 'Barang Keluar',
  'stock-card': 'Kartu Stok',
  'stock-opname': 'Stock Opname',
  'stock-opname-detail': 'Detail Stock Opname',
  requests: 'Permintaan ATK',
  'my-requests': 'Permintaan Saya',
  approvals: 'Approval Permintaan',
  distributions: 'Distribusi ATK',
  'distribution-history': 'Riwayat Distribusi',
  'reports-stock': 'Laporan Stok',
  'reports-stock-in': 'Laporan Barang Masuk',
  'reports-stock-out': 'Laporan Barang Keluar',
  'reports-requests': 'Laporan Permintaan',
  'reports-usage': 'Laporan Penggunaan ATK',
  'reports-opname': 'Laporan Stock Opname',
  users: 'Manajemen Pengguna',
  roles: 'Role & Permission',
  'audit-log': 'Audit Log',
  notifications: 'Notifikasi',
  'database-management': 'Backup & Restore Database',
  settings: 'Pengaturan',
}

export function Header() {
  const { currentPage, sidebarOpen, setSidebarOpen, user, setUser, setAuthenticated, setCurrentPage } = useAppStore()
  const [notifCount, setNotifCount] = useState(0)

  useEffect(() => {
    if (user) {
      fetch(`/api/notifications?userId=${user.id}&unread=true`)
        .then((r) => r.json())
        .then((d) => setNotifCount(d.total || 0))
        .catch(() => {})
    }
  }, [user])

  const handleLogout = () => {
    setUser(null)
    setAuthenticated(false)
    localStorage.removeItem('atk_user')
  }

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-40 bg-white border-b h-16 flex items-center px-4 lg:px-6 gap-4">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
        <Menu className="w-5 h-5" />
      </Button>

      <div className="hidden lg:block">
        <h2 className="text-lg font-semibold">{PAGE_TITLES[currentPage] || 'Dashboard'}</h2>
      </div>

      <div className="flex-1 max-w-md mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari..." className="pl-9 bg-muted/50" readOnly />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          onClick={() => setCurrentPage('notifications')}
        >
          <Bell className="w-5 h-5" />
          {notifCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-red-500">
              {notifCount > 9 ? '9+' : notifCount}
            </Badge>
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium leading-tight">{user?.name}</p>
                <p className="text-xs text-muted-foreground">{user?.roleName}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div>
                <p className="font-medium">{user?.name}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCurrentPage('notifications')}>
              <Bell className="mr-2 h-4 w-4" /> Notifikasi
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="mr-2 h-4 w-4" /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
