import { create } from 'zustand'

type PageKey =
  | 'dashboard'
  | 'items' | 'categories' | 'units' | 'suppliers' | 'workunits'
  | 'stock' | 'stock-in' | 'stock-out' | 'stock-card'
  | 'stock-opname' | 'stock-opname-detail'
  | 'requests' | 'my-requests' | 'approvals'
  | 'distributions' | 'distribution-history'
  | 'reports-stock' | 'reports-stock-in' | 'reports-stock-out' | 'reports-requests' | 'reports-usage' | 'reports-opname'
  | 'users' | 'roles' | 'audit-log' | 'notifications' | 'database-management'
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

interface AppSettings {
  id: string
  appName: string
  institutionName: string
  logoUrl: string
  version: string
  developer: string
}

interface AppState {
  // App Settings
  appSettings: AppSettings | null
  setAppSettings: (settings: AppSettings) => void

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
  appSettings: null,
  setAppSettings: (settings) => set({ appSettings: settings }),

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

export type { User, PageKey, AppSettings }

// ── Helper: fetch app settings once and store ──────────────────────
let _settingsFetched = false
export function fetchAppSettings() {
  if (_settingsFetched) return
  _settingsFetched = true
  fetch('/api/settings')
    .then((r) => r.ok ? r.json() : null)
    .then((data) => {
      if (data) {
        useAppStore.getState().setAppSettings(data)
        applySettingsSideEffects(data)
      }
    })
    .catch(() => { _settingsFetched = false })
}

// ── Helper: force re-fetch (used after saving settings) ──────────
export function refreshAppSettings() {
  _settingsFetched = false
  fetchAppSettings()
}

// ── Helper: apply side effects (title, favicon) ───────────────────
function applySettingsSideEffects(data: AppSettings) {
  if (typeof document === 'undefined') return
  const title = data.appName || 'SIMPATIK'
  const subtitle = data.institutionName ? ` - ${data.institutionName}` : ''
  document.title = `${title}${subtitle}`

  if (data.logoUrl) {
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.href = data.logoUrl
  }
}
