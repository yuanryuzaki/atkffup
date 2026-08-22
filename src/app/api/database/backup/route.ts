import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { readFileSync } from 'fs'
import { join } from 'path'

export async function POST() {
  try {
    // Read all data excluding user-related tables (User, Role, RolePermission, Permission)
    const [
      workUnits,
      categories,
      unitMeasurements,
      suppliers,
      items,
      priceHistories,
      stockTransactions,
      stockIns,
      stockInDetails,
      requests,
      requestDetails,
      requestApprovals,
      distributions,
      distributionDetails,
      stockOpnames,
      stockOpnameDetails,
      notifications,
      auditLogs,
      appSettings,
    ] = await Promise.all([
      db.workUnit.findMany({ orderBy: { createdAt: 'asc' } }),
      db.category.findMany({ orderBy: { createdAt: 'asc' } }),
      db.unitMeasurement.findMany({ orderBy: { createdAt: 'asc' } }),
      db.supplier.findMany({ orderBy: { createdAt: 'asc' } }),
      db.item.findMany({ orderBy: { createdAt: 'asc' } }),
      db.priceHistory.findMany({ orderBy: { createdAt: 'asc' } }),
      db.stockTransaction.findMany({ orderBy: { createdAt: 'asc' } }),
      db.stockIn.findMany({ orderBy: { createdAt: 'asc' } }),
      db.stockInDetail.findMany({ orderBy: { createdAt: 'asc' } }),
      db.request.findMany({ orderBy: { createdAt: 'asc' } }),
      db.requestDetail.findMany({ orderBy: { createdAt: 'asc' } }),
      db.requestApproval.findMany({ orderBy: { createdAt: 'asc' } }),
      db.distribution.findMany({ orderBy: { createdAt: 'asc' } }),
      db.distributionDetail.findMany({ orderBy: { createdAt: 'asc' } }),
      db.stockOpname.findMany({ orderBy: { createdAt: 'asc' } }),
      db.stockOpnameDetail.findMany({ orderBy: { createdAt: 'asc' } }),
      db.notification.findMany({ orderBy: { createdAt: 'asc' } }),
      db.auditLog.findMany({ orderBy: { createdAt: 'asc' } }),
      db.appSetting.findMany({ orderBy: { createdAt: 'asc' } }),
    ])

    // Count user-related data for info
    const userCount = await db.user.count()
    const roleCount = await db.role.count()

    const backup = {
      _meta: {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        appName: 'SIMPATIK',
        excludedTables: ['User', 'Role', 'RolePermission', 'Permission'],
        excludedCounts: { users: userCount, roles: roleCount },
      },
      data: {
        workUnits,
        categories,
        unitMeasurements,
        suppliers,
        items,
        priceHistories,
        stockTransactions,
        stockIns,
        stockInDetails,
        requests,
        requestDetails,
        requestApprovals,
        distributions,
        distributionDetails,
        stockOpnames,
        stockOpnameDetails,
        notifications,
        auditLogs,
        appSettings,
      },
    }

    // Count totals for summary
    const totalRecords = Object.values(backup.data).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    )

    return NextResponse.json({
      success: true,
      backup,
      summary: {
        totalRecords,
        tables: Object.entries(backup.data).map(([k, v]) => ({
          table: k,
          records: (v as unknown[]).length,
        })),
      },
    })
  } catch (error) {
    console.error('Backup error:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal membuat backup: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    )
  }
}
