import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') || 'stock'
    const dateFrom = searchParams.get('dateFrom') || searchParams.get('startDate') || ''
    const dateTo = searchParams.get('dateTo') || searchParams.get('endDate') || ''
    const categoryId = searchParams.get('categoryId') || ''
    const supplierId = searchParams.get('supplierId') || ''
    const workUnitId = searchParams.get('workUnitId') || ''
    const status = searchParams.get('status') || ''
    const search = searchParams.get('search') || ''

    const dateFilter: Record<string, unknown> = {}
    if (dateFrom) dateFilter.gte = new Date(dateFrom)
    if (dateTo) dateFilter.lte = new Date(dateTo + 'T23:59:59')

    if (type === 'stock') {
      const where: Record<string, unknown> = { isActive: true }
      if (categoryId) where.categoryId = categoryId

      const items = await db.item.findMany({
        where,
        include: { category: true, unit: true },
        orderBy: { name: 'asc' },
      })

      const itemsWithStatus = items.map((item) => {
        let status = 'AMAN'
        if (item.currentStock === 0) {
          status = item.minStock > 0 ? 'KRITIS' : 'HABIS'
        } else if (item.currentStock <= item.minStock) {
          status = 'MINIMUM'
        }
        return {
          id: item.id,
          code: item.code,
          name: item.name,
          categoryName: item.category?.name ?? '-',
          unitName: item.unit?.name ?? '-',
          currentStock: item.currentStock,
          minStock: item.minStock,
          maxStock: item.maxStock,
          unitPrice: item.unitPrice,
          totalValue: item.currentStock * item.unitPrice,
          status,
        }
      })

      // Apply status filter (done in-memory since status is computed)
      const filtered = status
        ? itemsWithStatus.filter((item) => item.status === status)
        : itemsWithStatus

      return NextResponse.json(filtered)
    }

    if (type === 'stock-in') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter
      if (supplierId) where.supplierId = supplierId
      if (search) where.transactionNo = { contains: search }

      const records = await db.stockIn.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          supplier: { select: { name: true } },
          user: { select: { name: true } },
          details: { select: { id: true } },
        },
        take: 200,
      })

      const data = records.map((r) => ({
        id: r.id,
        code: r.transactionNo,
        date: r.date.toISOString(),
        supplierName: r.supplier?.name ?? '-',
        invoiceNumber: r.invoiceNo ?? '-',
        itemCount: r.details.length,
        totalValue: r.totalAmount,
        userName: r.user?.name ?? '-',
      }))

      return NextResponse.json(data)
    }

    if (type === 'stock-out') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter
      if (workUnitId) where.workUnitId = workUnitId

      const records = await db.distribution.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          request: { include: { user: { select: { name: true } } } },
          user: { select: { name: true } },
          workUnit: { select: { name: true } },
          details: { select: { id: true } },
        },
        take: 200,
      })

      const data = records.map((r) => ({
        id: r.id,
        code: r.distributionNo,
        date: r.date.toISOString(),
        workUnitName: r.workUnit?.name ?? '-',
        applicantName: r.request?.user?.name ?? '-',
        itemCount: r.details.length,
        userName: r.user?.name ?? '-',
      }))

      return NextResponse.json(data)
    }

    if (type === 'requests') {
      const where: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) where.date = dateFilter
      if (workUnitId) where.workUnitId = workUnitId
      if (status) where.status = status

      const records = await db.request.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          user: { select: { name: true } },
          workUnit: { select: { name: true } },
          details: { select: { id: true } },
        },
        take: 200,
      })

      const data = records.map((r) => ({
        id: r.id,
        code: r.requestNo,
        date: r.date.toISOString(),
        applicantName: r.user?.name ?? '-',
        workUnitName: r.workUnit?.name ?? '-',
        status: r.status,
        itemCount: r.details.length,
        purpose: r.purpose,
      }))

      return NextResponse.json(data)
    }

    if (type === 'usage') {
      const distWhere: Record<string, unknown> = {}
      if (Object.keys(dateFilter).length > 0) distWhere.date = dateFilter

      const topItems = await db.distributionDetail.groupBy({
        by: ['itemId'],
        where: distWhere,
        _sum: { givenQty: true },
        orderBy: { _sum: { givenQty: 'desc' } },
        take: 20,
      })
      const topItemsData = []
      for (const ti of topItems) {
        const item = await db.item.findUnique({
          where: { id: ti.itemId },
          include: { category: true, unit: true },
        })
        if (item) {
          topItemsData.push({
            id: item.id,
            name: item.name,
            code: item.code,
            categoryName: item.category?.name ?? '-',
            totalUsed: ti._sum.givenQty || 0,
            unitPrice: item.unitPrice,
            totalValue: (ti._sum.givenQty || 0) * item.unitPrice,
          })
        }
      }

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
        if (wu) {
          topUnitsData.push({
            id: wu.id,
            name: wu.name,
            code: wu.code,
            totalDistributions: tu._count,
          })
        }
      }

      return NextResponse.json({ topItems: topItemsData, topUnits: topUnitsData })
    }

    if (type === 'opname') {
      const records = await db.stockOpname.findMany({
        orderBy: { date: 'desc' },
        include: {
          user: { select: { name: true } },
          details: { select: { id: true, difference: true } },
        },
        take: 200,
      })

      const data = records.map((r) => ({
        id: r.id,
        code: r.opnameNo,
        date: r.date.toISOString(),
        userName: r.user?.name ?? '-',
        itemCount: r.details.length,
        totalDifference: r.details.reduce((s, d) => s + d.difference, 0),
        status: r.status,
      }))

      return NextResponse.json(data)
    }

    return NextResponse.json({ error: 'Tipe laporan tidak dikenal' }, { status: 400 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal memuat laporan' }, { status: 500 })
  }
}
