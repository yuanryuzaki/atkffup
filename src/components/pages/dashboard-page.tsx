'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  Package, Warehouse, AlertTriangle, AlertOctagon,
  FileText, Clock, CheckCircle, XCircle,
  ArrowDownToLine, ArrowUpFromLine,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'

// ── Types ────────────────────────────────────────────────────────────────

interface MonthlyEntry {
  month: string
  count: number
  amount?: number
}

interface StatusEntry {
  name: string
  value: number
}

interface DashboardData {
  totalItems: number
  totalStock: number
  warningItems: number
  criticalItems: number
  totalRequests: number
  pendingRequests: number
  approvedRequests: number
  rejectedRequests: number
  stockInThisMonth: number
  stockOutThisMonth: number
  monthlyStockIn: MonthlyEntry[]
  monthlyStockOut: MonthlyEntry[]
  requestStatusData: StatusEntry[]
}

// ── Color Maps ───────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  DIAJUKAN: '#f59e0b',
  DISETUJUI: '#10b981',
  DITOLAK: '#ef4444',
  SELESAI: '#14b8a6',
  DIPROSES: '#3b82f6',
  DIBATALKAN: '#6b7280',
}

const iconColorMap: Record<string, { bg: string; text: string; ring: string }> = {
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-100' },
  blue:    { bg: 'bg-blue-50',    text: 'text-blue-600',    ring: 'ring-blue-100' },
  amber:   { bg: 'bg-amber-50',   text: 'text-amber-600',   ring: 'ring-amber-100' },
  red:     { bg: 'bg-red-50',     text: 'text-red-600',     ring: 'ring-red-100' },
  indigo:  { bg: 'bg-indigo-50',  text: 'text-indigo-600',  ring: 'ring-indigo-100' },
  orange:  { bg: 'bg-orange-50',  text: 'text-orange-600',  ring: 'ring-orange-100' },
}

// ── Animation Variant ────────────────────────────────────────────────────

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
}

// ── Stat Card ────────────────────────────────────────────────────────────

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color: keyof typeof iconColorMap
  delay?: number
}

function StatCard({ title, value, icon, color, delay = 0 }: StatCardProps) {
  const c = iconColorMap[color]
  return (
    <motion.div {...fadeUp} transition={{ duration: 0.4, delay }}>
      <Card className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow">
        <CardContent className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500 truncate">{title}</p>
              <p className="text-2xl font-bold mt-1 text-slate-900">{value}</p>
            </div>
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ring-2 ${c.bg} ${c.text} ${c.ring}`}
            >
              {icon}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ── Chart Card Wrapper ───────────────────────────────────────────────────

interface ChartCardProps {
  title: string
  delay?: number
  children: React.ReactNode
}

function ChartCard({ title, delay = 0, children }: ChartCardProps) {
  return (
    <motion.div {...fadeUp} transition={{ duration: 0.45, delay }}>
      <Card className="bg-white rounded-xl shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold text-slate-800">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </motion.div>
  )
}

// ── Custom Tooltip ───────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white rounded-lg shadow-lg border border-slate-200 px-3 py-2 text-sm">
      <p className="font-medium text-slate-700 mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-slate-600">
          <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: entry.color }} />
          {entry.name}: <span className="font-semibold">{entry.value.toLocaleString('id-ID')}</span>
        </p>
      ))}
    </div>
  )
}

// ── Pie Label ────────────────────────────────────────────────────────────

const renderPieLabel = ({ name, percent }: { name: string; percent: number }) =>
  `${name}  ${(percent * 100).toFixed(0)}%`

// ── Dashboard Skeleton ───────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="space-y-1">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      {/* Row 2 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      {/* Row 3 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-[380px] rounded-xl" />
        <Skeleton className="h-[380px] rounded-xl" />
      </div>
      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-[380px] rounded-xl" />
        <Skeleton className="h-[380px] rounded-xl" />
      </div>
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard')
      .then((r) => {
        if (!r.ok) throw new Error('Gagal memuat data')
        return r.json()
      })
      .then((d) => {
        setData(d)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        toast.error('Gagal memuat data dashboard')
        setLoading(false)
      })
  }, [])

  if (loading) return <DashboardSkeleton />
  if (!data) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500">Tidak ada data yang tersedia.</p>
      </div>
    )
  }

  const now = new Date()
  const monthLabel = format(now, 'MMMM yyyy', { locale: idLocale })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div {...fadeUp} transition={{ duration: 0.35 }}>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          Ringkasan data manajemen ATK — {monthLabel}
        </p>
      </motion.div>

      {/* ── Row 1: Stock Overview ────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Jenis Barang"
          value={data.totalItems}
          icon={<Package className="w-5 h-5" />}
          color="emerald"
          delay={0.05}
        />
        <StatCard
          title="Total Stok"
          value={data.totalStock.toLocaleString('id-ID')}
          icon={<Warehouse className="w-5 h-5" />}
          color="blue"
          delay={0.1}
        />
        <StatCard
          title="Stok Minimum"
          value={data.warningItems}
          icon={<AlertTriangle className="w-5 h-5" />}
          color="amber"
          delay={0.15}
        />
        <StatCard
          title="Stok Kritis"
          value={data.criticalItems}
          icon={<AlertOctagon className="w-5 h-5" />}
          color="red"
          delay={0.2}
        />
      </div>

      {/* ── Row 2: Requests ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Permintaan"
          value={data.totalRequests}
          icon={<FileText className="w-5 h-5" />}
          color="indigo"
          delay={0.25}
        />
        <StatCard
          title="Menunggu Approval"
          value={data.pendingRequests}
          icon={<Clock className="w-5 h-5" />}
          color="amber"
          delay={0.3}
        />
        <StatCard
          title="Disetujui"
          value={data.approvedRequests}
          icon={<CheckCircle className="w-5 h-5" />}
          color="emerald"
          delay={0.35}
        />
        <StatCard
          title="Ditolak"
          value={data.rejectedRequests}
          icon={<XCircle className="w-5 h-5" />}
          color="red"
          delay={0.4}
        />
      </div>

      {/* ── Row 3: This Month ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Barang Masuk Bulan Ini"
          value={data.stockInThisMonth}
          icon={<ArrowDownToLine className="w-5 h-5" />}
          color="emerald"
          delay={0.45}
        />
        <StatCard
          title="Barang Keluar Bulan Ini"
          value={data.stockOutThisMonth}
          icon={<ArrowUpFromLine className="w-5 h-5" />}
          color="orange"
          delay={0.5}
        />
      </div>

      {/* ── Charts Row 1 ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Barang Masuk per Bulan */}
        <ChartCard title="Barang Masuk per Bulan" delay={0.55}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlyStockIn}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="month"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
              />
              <YAxis
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                allowDecimals={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="count"
                name="Jumlah Transaksi"
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: Barang Keluar per Bulan */}
        <ChartCard title="Barang Keluar per Bulan" delay={0.6}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlyStockOut}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="month"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
              />
              <YAxis
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                allowDecimals={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="count"
                name="Jumlah Distribusi"
                fill="#f97316"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ── Charts Row 2 ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Permintaan berdasarkan Status (Pie) */}
        <ChartCard title="Permintaan berdasarkan Status" delay={0.65}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data.requestStatusData || []}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                nameKey="name"
                label={renderPieLabel}
                labelLine={{ stroke: '#94a3b8' }}
              >
                {(data.requestStatusData || []).map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={STATUS_COLORS[entry.name] || '#6b7280'}
                  />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                iconSize={10}
                formatter={(value: string) => (
                  <span className="text-sm text-slate-600">{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 4: Nilai Barang Masuk per Bulan (Bar/Area) */}
        <ChartCard title="Nilai Barang Masuk per Bulan" delay={0.7}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.monthlyStockIn}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="month"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
              />
              <YAxis
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#e2e8f0' }}
                tickFormatter={(v: number) =>
                  v >= 1_000_000
                    ? `${(v / 1_000_000).toFixed(1)}jt`
                    : v >= 1_000
                      ? `${(v / 1_000).toFixed(0)}rb`
                      : v.toLocaleString('id-ID')
                }
              />
              <Tooltip
                content={<ChartTooltip />}
                formatter={(value: number) => [
                  `Rp ${value.toLocaleString('id-ID')}`,
                  'Nilai',
                ]}
              />
              <Bar
                dataKey="amount"
                name="Nilai (Rp)"
                fill="#14b8a6"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  )
}
