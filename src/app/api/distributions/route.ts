import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const [distributions, total] = await Promise.all([
      db.distribution.findMany({
        orderBy: { date: 'desc' },
        include: {
          request: {
            include: {
              user: { select: { name: true } },
            },
          },
          user: { select: { id: true, name: true } },
          workUnit: { select: { id: true, name: true } },
          details: {
            include: {
              item: { select: { name: true, code: true, unit: { select: { name: true } } } },
            },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.distribution.count(),
    ])

    return NextResponse.json({ data: distributions, total, page, pageSize })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data distribusi' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { requestId, userId, workUnitId, details: distDetails, notes } = body

    // Generate code: DIST-YYYYMM-NNNN
    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const prefix = `DIST-${yyyy}${mm}-`

    const lastDist = await db.distribution.findFirst({
      where: { distributionNo: { startsWith: prefix } },
      orderBy: { distributionNo: 'desc' },
      select: { distributionNo: true },
    })
    const lastNum = lastDist?.distributionNo
      ? parseInt(lastDist.distributionNo.replace(prefix, ''))
      : 0
    const distributionNo = `${prefix}${String(lastNum + 1).padStart(4, '0')}`

    const distribution = await db.distribution.create({
      data: {
        distributionNo,
        requestId,
        userId,
        workUnitId,
        date: new Date(),
        notes: notes || null,
        details: {
          create: distDetails.map(
            (d: { itemId: string; requestedQty: number; approvedQty: number; givenQty: number }) => ({
              itemId: d.itemId,
              requestedQty: d.requestedQty,
              approvedQty: d.approvedQty,
              givenQty: d.givenQty,
            }),
          ),
        },
      },
      include: {
        request: true,
        user: { select: { name: true } },
        workUnit: { select: { name: true } },
        details: { include: { item: true } },
      },
    })

    // Decrement item stock + create stock transactions
    for (const d of distDetails) {
      const item = await db.item.findUnique({ where: { id: d.itemId } })
      if (item) {
        const prev = item.currentStock
        const newStock = Math.max(0, prev - d.givenQty)
        await db.item.update({ where: { id: d.itemId }, data: { currentStock: newStock } })
        await db.stockTransaction.create({
          data: {
            itemId: d.itemId,
            type: 'OUT',
            quantity: d.givenQty,
            previousStock: prev,
            newStock,
            referenceId: distribution.id,
            referenceType: 'DISTRIBUTION',
            notes: `Distribusi ${distributionNo}`,
          },
        })
      }
    }

    // Update request status to SELESAI
    await db.request.update({
      where: { id: requestId },
      data: { status: 'SELESAI', completedAt: new Date() },
    })

    // Notify requester
    const req = await db.request.findUnique({ where: { id: requestId } })
    if (req) {
      await db.notification.create({
        data: {
          userId: req.userId,
          title: 'Distribusi Selesai',
          message: `Permintaan ${req.requestNo} telah didistribusikan`,
          type: 'SUCCESS',
        },
      })
    }

    await db.auditLog.create({
      data: {
        userId,
        activity: 'CREATE',
        module: 'DISTRIBUTION',
        transactionId: distribution.id,
        detail: distributionNo,
      },
    })

    return NextResponse.json(distribution, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal mendistribusikan' }, { status: 500 })
  }
}
