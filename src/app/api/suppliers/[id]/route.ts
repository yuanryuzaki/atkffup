import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supplier = await db.supplier.findUnique({
      where: { id },
      include: { _count: { select: { stockIns: true } } },
    })
    if (!supplier) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(supplier)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const supplier = await db.supplier.update({
      where: { id },
      data: {
        code: body.code,
        name: body.name,
        contactName: body.contactName ?? undefined,
        phone: body.phone ?? undefined,
        email: body.email ?? undefined,
        address: body.address ?? undefined,
        npwp: body.npwp ?? undefined,
        notes: body.notes ?? undefined,
        isActive: body.isActive ?? true,
      },
    })
    return NextResponse.json(supplier)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate supplier' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.supplier.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus supplier' }, { status: 500 })
  }
}
