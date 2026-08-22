import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

interface BackupPayload {
  _meta?: {
    version?: string
    exportedAt?: string
    appName?: string
  }
  data: Record<string, Record<string, unknown>[]> // tableName -> records[]
}

// Tables in insert order (respecting foreign key dependencies)
const RESTORE_ORDER: { key: string; model: string }[] = [
  { key: 'appSettings', model: 'appSetting' },
  { key: 'unitMeasurements', model: 'unitMeasurement' },
  { key: 'categories', model: 'category' },
  { key: 'workUnits', model: 'workUnit' },
  { key: 'suppliers', model: 'supplier' },
  { key: 'items', model: 'item' },
  { key: 'priceHistories', model: 'priceHistory' },
  { key: 'stockTransactions', model: 'stockTransaction' },
  { key: 'stockIns', model: 'stockIn' },
  { key: 'stockInDetails', model: 'stockInDetail' },
  { key: 'requests', model: 'request' },
  { key: 'requestDetails', model: 'requestDetail' },
  { key: 'requestApprovals', model: 'requestApproval' },
  { key: 'distributions', model: 'distribution' },
  { key: 'distributionDetails', model: 'distributionDetail' },
  { key: 'stockOpnames', model: 'stockOpname' },
  { key: 'stockOpnameDetails', model: 'stockOpnameDetail' },
  { key: 'notifications', model: 'notification' },
  { key: 'auditLogs', model: 'auditLog' },
]

export async function POST(request: Request) {
  try {
    const body = await request.json() as BackupPayload

    if (!body?.data) {
      return NextResponse.json({ success: false, error: 'Format backup tidak valid' }, { status: 400 })
    }

    // Get a valid user ID to use for user-referencing fields
    const firstUser = await db.user.findFirst({ select: { id: true } })
    const validUserId = firstUser?.id

    const results: { table: string; inserted: number; skipped: number }[] = []
    let totalInserted = 0

    await db.$transaction(async (tx) => {
      // Delete existing non-user data in reverse dependency order
      const deleteOrder = [...RESTORE_ORDER].reverse()
      for (const { model } of deleteOrder) {
        try {
          // @ts-expect-error dynamic model access
          await tx[model].deleteMany({})
        } catch {
 // table may be empty
        }
      }

      // Insert backup data in dependency order, preserving IDs
      for (const { key, model } of RESTORE_ORDER) {
        const records = body.data[key] as Record<string, unknown>[] | undefined
        if (!records || records.length === 0) {
          results.push({ table: key, inserted: 0, skipped: 0 })
          continue
        }

        let inserted = 0
        let skipped = 0

        for (const record of records) {
          const cleaned: Record<string, unknown> = {}
          for (const [field, value] of Object.entries(record)) {
            // Skip Prisma virtual/relation fields
            if (field.startsWith('_')) continue
            // Keep id, createdAt, updatedAt for data fidelity
            cleaned[field] = value
          }

          // Replace userId references with valid user if needed
          if (validUserId) {
            if ('userId' in cleaned && cleaned.userId) cleaned.userId = validUserId
            if ('approvedBy' in cleaned && cleaned.approvedBy) cleaned.approvedBy = validUserId
          } else {
            // No users exist - nullify user references
            if ('userId' in cleaned) cleaned.userId = null
            if ('approvedBy' in cleaned) cleaned.approvedBy = null
          }

          try {
            // @ts-expect-error dynamic model access
            await tx[model].create({ data: cleaned })
            inserted++
          } catch (err) {
            skipped++
            console.warn(`Skip ${model} record:`, (err as Error).message?.substring(0, 100))
          }
        }

        results.push({ table: key, inserted, skipped })
        totalInserted += inserted
      }
    }, { timeout: 120000 })

    return NextResponse.json({
      success: true,
      message: `Restore berhasil! ${totalInserted} record dipulihkan.`,
      totalInserted,
      details: results,
    })
  } catch (error) {
    console.error('Restore error:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal restore: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    )
  }
}
