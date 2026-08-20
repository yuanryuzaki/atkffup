import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const status = searchParams.get('status') || ''

    const where: Record<string, unknown> = {}
    if (status) where.status = status

    const [opnames, total] = await Promise.all([
      db.stockOpname.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          approver: { select: { id: true, name: true } },
          details: { include: { item: { select: { name: true, code: true, unit: { select: { name: true } } } } } },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.stockOpname.count({ where }),
    ])

    return NextResponse.json({ data: opnames, total, page, pageSize })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data stock opname' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, date, details, notes } = body

    // Generate code: SO-YYYYMM-NNNN
    const opDate = new Date(date)
    const yyyy = opDate.getFullYear()
    const mm = String(opDate.getMonth() + 1).padStart(2, '0')
    const prefix = `SO-${yyyy}${mm}-`

    const lastOp = await db.stockOpname.findFirst({
      where: { opnameNo: { startsWith: prefix } },
      orderBy: { opnameNo: 'desc' },
      select: { opnameNo: true },
    })
    const lastNum = lastOp?.opnameNo
      ? parseInt(lastOp.opnameNo.replace(prefix, ''))
      : 0
    const opnameNo = `${prefix}${String(lastNum + 1).padStart(4, '0')}`

    // Build details with system stock
    const opnameDetails = await Promise.all(
      details.map(async (d: { itemId: string; physicalStock: number; notes?: string }) => {
        const item = await db.item.findUnique({ where: { id: d.itemId } })
        const systemStock = item?.currentStock || 0
        return {
          itemId: d.itemId,
          systemStock,
          physicalStock: d.physicalStock,
          difference: systemStock - d.physicalStock,
          notes: d.notes || null,
        }
      }),
    )

    const opname = await db.stockOpname.create({
      data: {
        opnameNo,
        date: new Date(date),
        userId,
        notes: notes || null,
        status: 'DRAFT',
        details: { create: opnameDetails },
      },
      include: {
        user: { select: { name: true } },
        details: { include: { item: { select: { name: true, code: true } } } },
      },
    })

    await db.auditLog.create({
      data: {
        userId,
        activity: 'CREATE',
        module: 'STOCK_OPNAME',
        transactionId: opname.id,
        detail: opnameNo,
      },
    })

    return NextResponse.json(opname, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat stock opname' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, userId } = body

    const opname = await db.stockOpname.findUnique({
      where: { id },
      include: { details: true },
    })

    if (!opname) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    if (opname.status !== 'DRAFT') {
      return NextResponse.json({ error: 'Hanya draft yang dapat diapprove' }, { status: 400 })
    }

    // Adjust stock for each detail
    for (const d of opname.details) {
      const item = await db.item.findUnique({ where: { id: d.itemId } })
      if (item) {
        const prev = item.currentStock
        const newStock = d.physicalStock
        await db.item.update({ where: { id: d.itemId }, data: { currentStock: newStock } })
        if (prev !== newStock) {
          await db.stockTransaction.create({
            data: {
              itemId: d.itemId,
              type: 'ADJUSTMENT',
              quantity: Math.abs(prev - newStock),
              previousStock: prev,
              newStock,
              referenceId: id,
              referenceType: 'STOCK_OPNAME',
              notes: `Stock opname ${opname.opnameNo}`,
            },
          })
        }
      }
    }

    const updated = await db.stockOpname.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedBy: userId,
        approvedAt: new Date(),
      },
      include: {
        user: { select: { name: true } },
        approver: { select: { name: true } },
        details: { include: { item: { select: { name: true, code: true } } } },
      },
    })

    await db.auditLog.create({
      data: {
        userId: userId || undefined,
        activity: 'APPROVE',
        module: 'STOCK_OPNAME',
        transactionId: id,
        detail: `Approved ${opname.opnameNo}`,
      },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal approve stock opname' }, { status: 500 })
  }
}
