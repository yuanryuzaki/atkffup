import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'stock'
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const categoryId = searchParams.get('categoryId') || ''

    const dateFilter: Record<string, unknown> = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) dateFilter.lte = new Date(endDate)

    if (type === 'stock') {
      const where: Record<string, unknown> = { isActive: true }
      if (categoryId) where.categoryId = categoryId

      const items = await db.item.findMany({
        where,
        include: { category: true, unit: true },
        orderBy: { name: 'asc' },
      })

      const itemsWithStatus = items.map((item) => {
        let stockStatus = 'AMAN'
        if (item.currentStock === 0) {
          stockStatus = item.minStock > 0 ? 'KRITIS' : 'HABIS'
        } else if (item.currentStock <= item.minStock) {
          stockStatus = 'MINIMUM'
        }
        return { ...item, stockStatus }
      })

      return NextResponse.json(itemsWithStatus)
    }

    if (type === 'stock-in') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter

      const records = await db.stockIn.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          supplier: { select: { name: true } },
          user: { select: { name: true } },
          details: { include: { item: { select: { name: true, code: true, unit: { select: { name: true } } } } } },
        },
        take: 200,
      })
      return NextResponse.json(records)
    }

    if (type === 'stock-out') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter

      const records = await db.distribution.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          request: { include: { user: { select: { name: true } } } },
          user: { select: { name: true } },
          workUnit: { select: { name: true } },
          details: { include: { item: { select: { name: true, code: true, unit: { select: { name: true } } } } } },
        },
        take: 200,
      })
      return NextResponse.json(records)
    }

    if (type === 'requests') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter

      const records = await db.request.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          user: { select: { name: true } },
          workUnit: { select: { name: true } },
          details: { include: { item: { select: { name: true, code: true } } } },
        },
        take: 200,
      })
      return NextResponse.json(records)
    }

    if (type === 'usage') {
      const txWhere: Record<string, unknown> = { type: 'OUT' }
      if (Object.keys(dateFilter).length > 0) txWhere.createdAt = dateFilter

      const topItems = await db.stockTransaction.groupBy({
        by: ['itemId'],
        where: txWhere,
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 20,
      })
      const topItemsData = []
      for (const ti of topItems) {
        const item = await db.item.findUnique({ where: { id: ti.itemId }, include: { category: true, unit: true } })
        if (item) topItemsData.push({ ...item, totalUsed: ti._sum.quantity || 0 })
      }

      const distWhere: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) distWhere.date = dateFilter

      const topUnits = await db.distribution.groupBy({
        by: ['workUnitId'],
        where: distWhere,
        _count: true,
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      })
      const topUnitsData = []
      for (const tu of topUnits) {
        const wu = await db.workUnit.findUnique({ where: { id: tu.workUnitId } })
        if (wu) topUnitsData.push({ ...wu, totalDistributions: tu._count })
      }

      return NextResponse.json({ topItems: topItemsData, topUnits: topUnitsData })
    }

    return NextResponse.json({ error: 'Tipe laporan tidak dikenal' }, { status: 400 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal memuat laporan' }, { status: 500 })
  }
}
