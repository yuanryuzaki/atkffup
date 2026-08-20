import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

function computeStockStatus(currentStock: number, minStock: number): string {
  if (currentStock === 0) {
    return minStock > 0 ? 'KRITIS' : 'HABIS'
  }
  if (currentStock <= minStock) {
    return 'MINIMUM'
  }
  return 'AMAN'
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('categoryId') || ''

    const where: Record<string, unknown> = { isActive: true }
    if (search) {
      ;(where as Record<string, unknown>).OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ]
    }
    if (categoryId) where.categoryId = categoryId

    const items = await db.item.findMany({
      where,
      include: { category: true, unit: true },
      orderBy: { currentStock: 'asc' },
    })

    // Compute stock status and optionally filter
    const itemsWithStatus = items.map((item) => ({
      ...item,
      stockStatus: computeStockStatus(item.currentStock, item.minStock),
    }))

    const filtered = status
      ? itemsWithStatus.filter((item) => item.stockStatus === status)
      : itemsWithStatus

    return NextResponse.json(filtered)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data stok' }, { status: 500 })
  }
}
