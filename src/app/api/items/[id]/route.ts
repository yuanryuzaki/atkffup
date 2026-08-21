import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const item = await db.item.findUnique({
      where: { id },
      include: { category: true, unit: true },
    })
    if (!item) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(item)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const item = await db.item.update({
      where: { id },
      data: {
        name: body.name,
        categoryId: body.categoryId,
        unitId: body.unitId,
        brand: body.brand ?? undefined,
        specification: body.specification ?? undefined,
        storageLocation: body.storageLocation ?? undefined,
        minStock: body.minStock !== undefined ? parseInt(body.minStock) : undefined,
        maxStock: body.maxStock !== undefined ? (body.maxStock ? parseInt(body.maxStock) : null) : undefined,
        unitPrice: body.unitPrice !== undefined ? parseFloat(body.unitPrice) : undefined,
        barcode: body.barcode ?? undefined,
        photo: body.photo ?? undefined,
        notes: body.notes ?? undefined,
      },
      include: { category: true, unit: true },
    })
    return NextResponse.json(item)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate barang' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.item.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus barang' }, { status: 500 })
  }
}
