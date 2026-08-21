import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('categoryId') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const where: Record<string, unknown> = { isActive: true }
    if (search) {
      ;(where as Record<string, unknown>).OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ]
    }
    if (categoryId) where.categoryId = categoryId

    // Status filter based on stock levels vs minStock
    if (status === 'AMAN') {
      ;(where as Record<string, unknown>).currentStock = { gt: 0 }
    } else if (status === 'MINIMUM') {
      ;(where as Record<string, unknown>).currentStock = { gt: 0 }
    } else if (status === 'KRITIS' || status === 'HABIS') {
      ;(where as Record<string, unknown>).currentStock = 0
    }

    const [items, total] = await Promise.all([
      db.item.findMany({
        where,
        include: { category: true, unit: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.item.count({ where }),
    ])

    // Compute stock status for each item
    const itemsWithStatus = items.map((item) => {
      let stockStatus = 'AMAN'
      if (item.currentStock === 0) {
        stockStatus = item.minStock > 0 ? 'KRITIS' : 'HABIS'
      } else if (item.currentStock <= item.minStock) {
        stockStatus = 'MINIMUM'
      }
      return { ...item, stockStatus }
    })

    // Apply post-filter for MINIMUM/KRITIS/HABIS since they depend on minStock
    let filteredItems = itemsWithStatus
    if (status === 'MINIMUM') {
      filteredItems = itemsWithStatus.filter((i) => i.stockStatus === 'MINIMUM')
    } else if (status === 'KRITIS') {
      filteredItems = itemsWithStatus.filter((i) => i.stockStatus === 'KRITIS')
    } else if (status === 'HABIS') {
      filteredItems = itemsWithStatus.filter((i) => i.stockStatus === 'HABIS')
    }

    return NextResponse.json({ data: filteredItems, total, page, pageSize })
  } catch (error) {
    return NextResponse.json({ error: 'Gagal memuat data barang' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const count = await db.item.count()
    const code = `ATK-${String(count + 1).padStart(3, '0')}`

    const item = await db.item.create({
      data: {
        code,
        name: body.name,
        categoryId: body.categoryId,
        unitId: body.unitId,
        brand: body.brand || null,
        specification: body.specification || null,
        storageLocation: body.storageLocation || null,
        minStock: parseInt(body.minStock) || 0,
        maxStock: body.maxStock ? parseInt(body.maxStock) : null,
        currentStock: 0,
        unitPrice: parseFloat(body.unitPrice) || 0,
        barcode: body.barcode || null,
        photo: body.photo || null,
        notes: body.notes || null,
      },
      include: { category: true, unit: true },
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat barang' }, { status: 500 })
  }
}
