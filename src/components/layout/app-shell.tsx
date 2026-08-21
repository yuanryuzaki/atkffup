'use client'

import { useEffect } from 'react'
import { useAppStore, type PageKey } from '@/lib/store'
import { LoginPage } from './login-page'
import { AppLayout } from './app-layout'
import { DashboardPage } from '@/components/pages/dashboard-page'
import { ItemsPage } from '@/components/pages/items-page'
import { CategoriesPage } from '@/components/pages/categories-page'
import { UnitsPage } from '@/components/pages/units-page'
import { SuppliersPage } from '@/components/pages/suppliers-page'
import { WorkUnitsPage } from '@/components/pages/workunits-page'
import { StockPage } from '@/components/pages/stock-page'
import { StockInPage } from '@/components/pages/stock-in-page'
import { StockCardPage } from '@/components/pages/stock-card-page'
import { StockOpnamePage } from '@/components/pages/stock-opname-page'
import { RequestsPage } from '@/components/pages/requests-page'
import { MyRequestsPage } from '@/components/pages/my-requests-page'
import { ApprovalsPage } from '@/components/pages/approvals-page'
import { DistributionsPage } from '@/components/pages/distributions-page'
import { DistributionHistoryPage } from '@/components/pages/distribution-history-page'
import { ReportsStockPage } from '@/components/pages/reports-stock-page'
import { ReportsStockInPage } from '@/components/pages/reports-stock-in-page'
import { ReportsStockOutPage } from '@/components/pages/reports-stock-out-page'
import { ReportsRequestsPage } from '@/components/pages/reports-requests-page'
import { ReportsUsagePage } from '@/components/pages/reports-usage-page'
import { ReportsOpnamePage } from '@/components/pages/reports-opname-page'
import { UsersPage } from '@/components/pages/users-page'
import { RolesPage } from '@/components/pages/roles-page'
import { AuditLogPage } from '@/components/pages/audit-log-page'
import { NotificationsPage } from '@/components/pages/notifications-page'

const PAGE_MAP: Record<PageKey, React.ComponentType> = {
  dashboard: DashboardPage,
  items: ItemsPage,
  categories: CategoriesPage,
  units: UnitsPage,
  suppliers: SuppliersPage,
  workunits: WorkUnitsPage,
  stock: StockPage,
  'stock-in': StockInPage,
  'stock-out': StockOutPlaceholder,
  'stock-card': StockCardPage,
  'stock-opname': StockOpnamePage,
  'stock-opname-detail': StockOpnamePage,
  requests: RequestsPage,
  'my-requests': MyRequestsPage,
  approvals: ApprovalsPage,
  distributions: DistributionsPage,
  'distribution-history': DistributionHistoryPage,
  'reports-stock': ReportsStockPage,
  'reports-stock-in': ReportsStockInPage,
  'reports-stock-out': ReportsStockOutPage,
  'reports-requests': ReportsRequestsPage,
  'reports-usage': ReportsUsagePage,
  'reports-opname': ReportsOpnamePage,
  users: UsersPage,
  roles: RolesPage,
  'audit-log': AuditLogPage,
  notifications: NotificationsPage,
  settings: SettingsPlaceholder,
}

function StockOutPlaceholder() {
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">Barang Keluar</h2>
      <p className="text-muted-foreground mt-2">Barang keluar tercatat melalui modul Distribusi.</p>
    </div>
  )
}

function SettingsPlaceholder() {
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">Pengaturan</h2>
      <p className="text-muted-foreground mt-2">Halaman pengaturan sistem.</p>
    </div>
  )
}

function PageRouter() {
  const { currentPage } = useAppStore()
  const Component = PAGE_MAP[currentPage] || DashboardPage
  return <Component />
}

export function AppShell() {
  const { isAuthenticated, user, setUser, setSidebarOpen } = useAppStore()

  // Safe because this component is loaded with ssr: false
  useEffect(() => {
    const saved = localStorage.getItem('atk_user')
    if (saved) {
      try {
        setUser(JSON.parse(saved))
      } catch {
        localStorage.removeItem('atk_user')
      }
    }

    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [setUser, setSidebarOpen])

  if (!isAuthenticated || !user) {
    return <LoginPage />
  }

  return (
    <AppLayout>
      <PageRouter />
    </AppLayout>
  )
}
