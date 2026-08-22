'use client'

import { useState, useEffect } from 'react'
import { useAppStore, fetchAppSettings, type PageKey } from '@/lib/store'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  LayoutDashboard, Package, Tag, Ruler, Truck, Building2, Warehouse,
  ArrowDownToLine, FileText, ClipboardCheck, FilePlus2, FileSearch,
  CheckCircle, Send, History, BarChart3, ArrowUpFromLine, TrendingUp,
  Users, Shield, ScrollText, Bell, ChevronDown, X, ChevronRight, Settings, Database
} from 'lucide-react'

interface MenuItem {
  key: PageKey
  label: string
  icon: React.ReactNode
  children?: { key: PageKey; label: string; icon: React.ReactNode }[]
}

const menuItems: MenuItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  {
    key: 'items', label: 'Master Data', icon: <Package className="w-4 h-4" />,
    children: [
      { key: 'items', label: 'Data Barang', icon: <Package className="w-3.5 h-3.5" /> },
      { key: 'categories', label: 'Kategori', icon: <Tag className="w-3.5 h-3.5" /> },
      { key: 'units', label: 'Satuan', icon: <Ruler className="w-3.5 h-3.5" /> },
      { key: 'suppliers', label: 'Supplier', icon: <Truck className="w-3.5 h-3.5" /> },
      { key: 'workunits', label: 'Unit Kerja', icon: <Building2 className="w-3.5 h-3.5" /> },
    ],
  },
  {
    key: 'stock', label: 'Persediaan', icon: <Warehouse className="w-4 h-4" />,
    children: [
      { key: 'stock', label: 'Stok Barang', icon: <Warehouse className="w-3.5 h-3.5" /> },
      { key: 'stock-in', label: 'Barang Masuk', icon: <ArrowDownToLine className="w-3.5 h-3.5" /> },
      { key: 'stock-card', label: 'Kartu Stok', icon: <FileText className="w-3.5 h-3.5" /> },
      { key: 'stock-opname', label: 'Stock Opname', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    ],
  },
  {
    key: 'requests', label: 'Permintaan', icon: <FilePlus2 className="w-4 h-4" />,
    children: [
      { key: 'requests', label: 'Permintaan ATK', icon: <FilePlus2 className="w-3.5 h-3.5" /> },
      { key: 'my-requests', label: 'Permintaan Saya', icon: <FileSearch className="w-3.5 h-3.5" /> },
      { key: 'approvals', label: 'Approval Permintaan', icon: <CheckCircle className="w-3.5 h-3.5" /> },
    ],
  },
  {
    key: 'distributions', label: 'Distribusi', icon: <Send className="w-4 h-4" />,
    children: [
      { key: 'distributions', label: 'Distribusi ATK', icon: <Send className="w-3.5 h-3.5" /> },
      { key: 'distribution-history', label: 'Riwayat Distribusi', icon: <History className="w-3.5 h-3.5" /> },
    ],
  },
  {
    key: 'reports-stock', label: 'Laporan', icon: <BarChart3 className="w-4 h-4" />,
    children: [
      { key: 'reports-stock', label: 'Laporan Stok', icon: <BarChart3 className="w-3.5 h-3.5" /> },
      { key: 'reports-stock-in', label: 'Barang Masuk', icon: <ArrowDownToLine className="w-3.5 h-3.5" /> },
      { key: 'reports-stock-out', label: 'Barang Keluar', icon: <ArrowUpFromLine className="w-3.5 h-3.5" /> },
      { key: 'reports-requests', label: 'Permintaan', icon: <FileText className="w-3.5 h-3.5" /> },
      { key: 'reports-usage', label: 'Penggunaan ATK', icon: <TrendingUp className="w-3.5 h-3.5" /> },
      { key: 'reports-opname', label: 'Stock Opname', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    ],
  },
  {
    key: 'users', label: 'Sistem', icon: <Users className="w-4 h-4" />,
    children: [
      { key: 'users', label: 'User', icon: <Users className="w-3.5 h-3.5" /> },
      { key: 'roles', label: 'Role', icon: <Shield className="w-3.5 h-3.5" /> },
      { key: 'audit-log', label: 'Audit Log', icon: <ScrollText className="w-3.5 h-3.5" /> },
      { key: 'notifications', label: 'Notifikasi', icon: <Bell className="w-3.5 h-3.5" /> },
      { key: 'database-management', label: 'Backup & Restore', icon: <Database className="w-3.5 h-3.5" /> },
      { key: 'settings', label: 'Setting Aplikasi', icon: <Settings className="w-3.5 h-3.5" /> },
    ],
  },
]

export function Sidebar() {
  const { currentPage, setCurrentPage, sidebarOpen, setSidebarOpen, appSettings } = useAppStore()

  useEffect(() => { fetchAppSettings() }, [])

  const appName = appSettings?.appName || 'SIMPATIK'
  const logoUrl = appSettings?.logoUrl
  const version = appSettings?.version
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    items: true,
    stock: true,
    requests: true,
  })

  const toggleMenu = (key: string) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleNavigate = (key: PageKey) => {
    setCurrentPage(key)
    if (window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }

  const isActive = (key: PageKey) => currentPage === key
  const isParentActive = (item: MenuItem) => {
    if (!item.children) return false
    return item.children.some((c) => currentPage === c.key)
  }

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full bg-slate-900 text-white transition-all duration-300 flex flex-col',
          sidebarOpen ? 'w-64' : 'w-0 overflow-hidden',
          'lg:relative lg:z-auto'
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-700/50 shrink-0">
          <div className="flex items-center gap-2 overflow-hidden">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={appName}
                className="w-8 h-8 rounded-lg object-contain bg-white shrink-0"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
                <Package className="w-4 h-4" />
              </div>
            )}
            <span className="font-bold text-lg whitespace-nowrap">{appName}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-white hover:bg-slate-800"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 py-2">
          <nav className="px-3 space-y-1">
            {menuItems.map((item) => {
              if (item.children) {
                return (
                  <Collapsible
                    key={item.key}
                    open={openMenus[item.key] || isParentActive(item)}
                    onOpenChange={() => toggleMenu(item.key)}
                  >
                    <CollapsibleTrigger asChild>
                      <button
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-slate-800',
                          isParentActive(item) && 'text-emerald-400'
                        )}
                      >
                        {item.icon}
                        <span className="flex-1 text-left">{item.label}</span>
                        <ChevronDown className={cn('w-4 h-4 transition-transform', openMenus[item.key] && 'rotate-180')} />
                      </button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pl-4 mt-1 space-y-0.5">
                      {item.children.map((child) => (
                        <button
                          key={child.key}
                          onClick={() => handleNavigate(child.key)}
                          className={cn(
                            'w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm transition-colors hover:bg-slate-800',
                            isActive(child.key)
                              ? 'bg-emerald-600/20 text-emerald-400 font-medium'
                              : 'text-slate-400'
                          )}
                        >
                          {child.icon}
                          <span>{child.label}</span>
                          {isActive(child.key) && <ChevronRight className="w-3 h-3 ml-auto" />}
                        </button>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                )
              }

              return (
                <button
                  key={item.key}
                  onClick={() => handleNavigate(item.key)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-slate-800',
                    isActive(item.key)
                      ? 'bg-emerald-600 text-white font-medium'
                      : 'text-slate-300'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </ScrollArea>

        <div className="p-4 border-t border-slate-700/50 shrink-0">
          <p className="text-xs text-slate-500 text-center">{appName}{version ? ` v${version}` : ''}</p>
        </div>
      </aside>
    </>
  )
}
