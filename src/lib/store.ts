import { create } from 'zustand'

type PageKey =
  | 'dashboard'
  | 'items' | 'categories' | 'units' | 'suppliers' | 'workunits'
  | 'stock' | 'stock-in' | 'stock-out' | 'stock-card'
  | 'stock-opname' | 'stock-opname-detail'
  | 'requests' | 'my-requests' | 'approvals'
  | 'distributions' | 'distribution-history'
  | 'reports-stock' | 'reports-stock-in' | 'reports-stock-out' | 'reports-requests' | 'reports-usage' | 'reports-opname'
  | 'users' | 'roles' | 'audit-log' | 'notifications'
  | 'settings'

interface User {
  id: string
  email: string
  name: string
  nip?: string
  phone?: string
  avatar?: string
  roleId: string
  roleName: string
  workUnitId?: string
  workUnitName?: string
  permissions: string[]
}

interface AppState {
  // Navigation
  currentPage: PageKey
  setCurrentPage: (page: PageKey) => void
  pageParams: Record<string, string>
  setPageParams: (params: Record<string, string>) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void

  // Auth
  user: User | null
  setUser: (user: User | null) => void
  isAuthenticated: boolean
  setAuthenticated: (val: boolean) => void

  // Notifications
  unreadCount: number
  setUnreadCount: (count: number) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'dashboard',
  setCurrentPage: (page) => set({ currentPage: page, pageParams: {} }),
  pageParams: {},
  setPageParams: (params) => set({ pageParams: params }),
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  user: null,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  isAuthenticated: false,
  setAuthenticated: (val) => set({ isAuthenticated: val }),

  unreadCount: 0,
  setUnreadCount: (count) => set({ unreadCount: count }),
}))

export type { User, PageKey }
