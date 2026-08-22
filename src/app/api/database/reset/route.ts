import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
  try {
    const counts: { table: string; deleted: number }[] = []

    await db.$transaction(async (tx) => {
      // 1. Null out workUnitId on all Users first (FK constraint)
      const userUpdate = await tx.user.updateMany({ data: { workUnitId: null } })
      if (userUpdate.count > 0) {
        counts.push({ table: 'User (clear workUnitId)', deleted: userUpdate.count })
      }

      // 2. Delete in reverse dependency order
      const deleteOps: { table: string; fn: () => Promise<{ count: number }> }[] = [
        // Notifications (depends on user)
        { table: 'Notification', fn: () => tx.notification.deleteMany({}) },
        // Audit logs (depends on user, SetNull)
        { table: 'AuditLog', fn: () => tx.auditLog.deleteMany({}) },
        // Stock opname details (depends on stock opname, item)
        { table: 'StockOpnameDetail', fn: () => tx.stockOpnameDetail.deleteMany({}) },
        // Stock opnames (depends on user, approver)
        { table: 'StockOpname', fn: () => tx.stockOpname.deleteMany({}) },
        // Distribution details (depends on distribution, item)
        { table: 'DistributionDetail', fn: () => tx.distributionDetail.deleteMany({}) },
        // Distributions (depends on request, user, work unit)
        { table: 'Distribution', fn: () => tx.distribution.deleteMany({}) },
        // Request approvals (depends on request, user)
        { table: 'RequestApproval', fn: () => tx.requestApproval.deleteMany({}) },
        // Request details (depends on request, item)
        { table: 'RequestDetail', fn: () => tx.requestDetail.deleteMany({}) },
        // Requests (depends on user, work unit)
        { table: 'Request', fn: () => tx.request.deleteMany({}) },
        // Stock in details (depends on stock in, item)
        { table: 'StockInDetail', fn: () => tx.stockInDetail.deleteMany({}) },
        // Stock ins (depends on supplier, user)
        { table: 'StockIn', fn: () => tx.stockIn.deleteMany({}) },
        // Stock transactions (depends on item)
        { table: 'StockTransaction', fn: () => tx.stockTransaction.deleteMany({}) },
        // Price histories (depends on item, user)
        { table: 'PriceHistory', fn: () => tx.priceHistory.deleteMany({}) },
        // Items (depends on category, unit)
        { table: 'Item', fn: () => tx.item.deleteMany({}) },
        // Suppliers
        { table: 'Supplier', fn: () => tx.supplier.deleteMany({}) },
        // Work units (now safe — all users' workUnitId already nulled)
        { table: 'WorkUnit', fn: () => tx.workUnit.deleteMany({}) },
        // Categories
        { table: 'Category', fn: () => tx.category.deleteMany({}) },
        // Unit measurements
        { table: 'UnitMeasurement', fn: () => tx.unitMeasurement.deleteMany({}) },
        // App settings (will be re-created on next GET /api/settings)
        { table: 'AppSetting', fn: () => tx.appSetting.deleteMany({}) },
      ]

      for (const op of deleteOps) {
        const result = await op.fn()
        counts.push({ table: op.table, deleted: result.count })
      }
    }, { timeout: 120000 })

    // Count remaining protected data
    const [userCount, roleCount, permissionCount] = await db.$transaction([
      db.user.count(),
      db.role.count(),
      db.permission.count(),
    ])

    // Trigger re-creation of default AppSetting
    const existingSetting = await db.appSetting.findFirst()
    if (!existingSetting) {
      await db.appSetting.create({ data: {} })
    }

    return NextResponse.json({
      success: true,
      message: 'Database berhasil di-reset (data pengguna tetap aman)',
      userCount,
      roleCount,
      permissionCount,
      tablesReset: counts.filter(c => c.deleted > 0),
    })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal reset: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    )
  }
}
