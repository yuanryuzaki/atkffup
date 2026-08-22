import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
  try {
    // Delete all non-user data in reverse dependency order
    const deleteOps = [
      // Notifications (depends on user, but we keep users)
      () => db.notification.deleteMany({}),
      // Audit logs (depends on user)
      () => db.auditLog.deleteMany({}),
      // Stock opname details (depends on stock opname, item)
      () => db.stockOpnameDetail.deleteMany({}),
      // Stock opnames (depends on user)
      () => db.stockOpname.deleteMany({}),
      // Distribution details (depends on distribution, item)
      () => db.distributionDetail.deleteMany({}),
      // Distributions (depends on request, user, work unit)
      () => db.distribution.deleteMany({}),
      // Request approvals (depends on request, user)
      () => db.requestApproval.deleteMany({}),
      // Request details (depends on request, item)
      () => db.requestDetail.deleteMany({}),
      // Requests (depends on user, work unit)
      () => db.request.deleteMany({}),
      // Stock in details (depends on stock in, item)
      () => db.stockInDetail.deleteMany({}),
      // Stock ins (depends on supplier, user)
      () => db.stockIn.deleteMany({}),
      // Stock transactions (depends on item)
      () => db.stockTransaction.deleteMany({}),
      // Price histories (depends on item, user)
      () => db.priceHistory.deleteMany({}),
      // Items (depends on category, unit)
      () => db.item.deleteMany({}),
      // Suppliers
      () => db.supplier.deleteMany({}),
      // Work units
      () => db.workUnit.deleteMany({}),
      // Categories
      () => db.category.deleteMany({}),
      // Unit measurements
      () => db.unitMeasurement.deleteMany({}),
    ]

    const counts: { table: string; deleted: number }[] = []

    await db.$transaction(async (tx) => {
      for (const op of deleteOps) {
        try {
          const result = await op()
          counts.push({ table: op.name || 'unknown', deleted: result.count })
        } catch {
          counts.push({ table: op.name || 'unknown', deleted: 0 })
        }
      }
    }, { timeout: 60000 })

    // Count remaining user data
    const userCount = await db.user.count()
    const roleCount = await db.role.count()

    return NextResponse.json({
      success: true,
      message: 'Database berhasil di-reset (data pengguna tetap aman)',
      userCount,
      roleCount,
      tablesReset: counts,
    })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal reset: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    )
  }
}
