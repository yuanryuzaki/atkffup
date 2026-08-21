import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    // Total items
    const totalItems = await db.item.count({ where: { isActive: true } })
    const totalStock = await db.item.aggregate({
      _sum: { currentStock: true },
      where: { isActive: true },
    })

    // Stock status
    const minStockItems = await db.item.count({
      where: { isActive: true, currentStock: { gt: 0, lte: db.item.fields.minStock } },
    })
    // Fallback for complex query
    const allItems = await db.item.findMany({ where: { isActive: true } })
    let minCount = 0
    let criticalCount = 0
    let emptyCount = 0
    for (const item of allItems) {
      if (item.currentStock <= 0) emptyCount++
      else if (item.currentStock <= item.minStock * 0.5) criticalCount++
      else if (item.currentStock <= item.minStock) minCount++
    }

    // Request stats
    const totalRequests = await db.request.count()
    const pendingRequests = await db.request.count({ where: { status: 'DIAJUKAN' } })
    const approvedRequests = await db.request.count({ where: { status: { in: ['DISETUJUI', 'SELESAI', 'SEBAGIAN_DIPENUHI'] } } })
    const rejectedRequests = await db.request.count({ where: { status: 'DITOLAK' } })

    // Stock in/out this month
    const stockInThisMonth = await db.stockIn.count({ where: { date: { gte: startOfMonth } } })
    const distributionsThisMonth = await db.distribution.count({ where: { date: { gte: startOfMonth } } })

    // Monthly stock in data (last 6 months)
    const monthlyStockIn: { month: string; count: number; amount: number }[] = []
    const monthlyStockOut: { month: string; count: number }[] = []

    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59)
      const monthLabel = mStart.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })

      const sin = await db.stockIn.aggregate({
        _count: true,
        _sum: { totalAmount: true },
        where: { date: { gte: mStart, lte: mEnd } },
      })
      const sout = await db.distribution.aggregate({
        _count: true,
        where: { date: { gte: mStart, lte: mEnd } },
      })

      monthlyStockIn.push({ month: monthLabel, count: sin._count, amount: sin._sum.totalAmount || 0 })
      monthlyStockOut.push({ month: monthLabel, count: sout._count })
    }

    // Usage by unit
    const usageByUnit = await db.distribution.groupBy({
      by: ['workUnitId'],
      _count: true,
    })
    const unitUsageData = []
    for (const u of usageByUnit) {
      const unit = await db.workUnit.findUnique({ where: { id: u.workUnitId } })
      if (unit) {
        unitUsageData.push({ name: unit.name, value: u._count })
      }
    }

    // Top 10 most distributed items
    const topItems = await db.distributionDetail.groupBy({
      by: ['itemId'],
      _sum: { givenQty: true },
      orderBy: { _sum: { givenQty: 'desc' } },
      take: 10,
    })
    const topItemsData = []
    for (const t of topItems) {
      const item = await db.item.findUnique({ where: { id: t.itemId } })
      if (item) {
        topItemsData.push({ name: item.name, qty: t._sum.givenQty || 0 })
      }
    }

    // Requests by status
    const requestsByStatus = await db.request.groupBy({
      by: ['status'],
      _count: true,
    })
    const statusChartData = requestsByStatus.map((r) => ({
      name: r.status,
      value: r._count,
    }))

    return NextResponse.json({
      totalItems,
      totalStock: totalStock._sum.currentStock || 0,
      warningItems: minCount,
      criticalItems: criticalCount,
      totalRequests,
      pendingRequests,
      approvedRequests,
      rejectedRequests,
      stockInThisMonth,
      stockOutThisMonth: distributionsThisMonth,
      monthlyStockIn,
      monthlyStockOut,
      requestStatusData: statusChartData,
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}
