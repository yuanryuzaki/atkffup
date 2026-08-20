import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

function generateStockInCode(): string {
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const prefix = `IN-${yyyy}${mm}-`
  return prefix + '0001' // Will be recalculated below
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const supplierId = searchParams.get('supplierId') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const where: Record<string, unknown> = {}
    if (startDate) {
      ;(where as Record<string, unknown>).date = { ...((where as Record<string, unknown>).date as Record<string, unknown> || {}), gte: new Date(startDate) }
    }
    if (endDate) {
      ;(where as Record<string, unknown>).date = { ...((where as Record<string, unknown>).date as Record<string, unknown> || {}), lte: new Date(endDate) }
    }
    if (supplierId) where.supplierId = supplierId

    const [stockIns, total] = await Promise.all([
      db.stockIn.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          supplier: { select: { id: true, name: true } },
          user: { select: { id: true, name: true } },
          details: {
            include: {
              item: { include: { category: true, unit: true } },
            },
          },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.stockIn.count({ where }),
    ])

    return NextResponse.json({ data: stockIns, total, page, pageSize })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data barang masuk' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { details, userId, supplierId, date, invoiceNo, poNo, notes } = body

    // Generate code: IN-YYYYMM-NNNN
    const now = new Date(date)
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const prefix = `IN-${yyyy}${mm}-`

    const lastTx = await db.stockIn.findFirst({
      where: { transactionNo: { startsWith: prefix } },
      orderBy: { transactionNo: 'desc' },
      select: { transactionNo: true },
    })
    const lastNum = lastTx?.transactionNo
      ? parseInt(lastTx.transactionNo.replace(prefix, ''))
      : 0
    const transactionNo = `${prefix}${String(lastNum + 1).padStart(4, '0')}`

    let totalAmount = 0
    const stockInDetails = details.map(
      (d: { itemId: string; quantity: number; unitPrice: number }) => {
        const subtotal = d.quantity * d.unitPrice
        totalAmount += subtotal
        return { itemId: d.itemId, quantity: d.quantity, unitPrice: d.unitPrice, subtotal }
      },
    )

    const stockIn = await db.stockIn.create({
      data: {
        transactionNo,
        date: new Date(date),
        supplierId: supplierId || null,
        userId,
        invoiceNo: invoiceNo || null,
        poNo: poNo || null,
        notes: notes || null,
        totalAmount,
        details: { create: stockInDetails },
      },
      include: {
        supplier: true,
        user: { select: { id: true, name: true } },
        details: { include: { item: { include: { category: true, unit: true } } } },
      },
    })

    // Update item stock + create stock transactions
    for (const d of details) {
      const item = await db.item.findUnique({ where: { id: d.itemId } })
      if (item) {
        const prev = item.currentStock
        const newStock = prev + d.quantity
        await db.item.update({ where: { id: d.itemId }, data: { currentStock: newStock } })
        await db.stockTransaction.create({
          data: {
            itemId: d.itemId,
            type: 'IN',
            quantity: d.quantity,
            previousStock: prev,
            newStock,
            referenceId: stockIn.id,
            referenceType: 'STOCK_IN',
            notes: `Barang masuk ${transactionNo}`,
          },
        })
      }
    }

    await db.auditLog.create({
      data: {
        userId,
        activity: 'CREATE',
        module: 'STOCK_IN',
        transactionId: stockIn.id,
        detail: `Barang masuk ${transactionNo}`,
      },
    })

    return NextResponse.json(stockIn, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal menyimpan barang masuk' }, { status: 500 })
  }
}
