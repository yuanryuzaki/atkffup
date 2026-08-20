import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const unit = await db.unitMeasurement.findUnique({
      where: { id },
      include: { _count: { select: { items: true } } },
    })
    if (!unit) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(unit)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const unit = await db.unitMeasurement.update({
      where: { id },
      data: { name: body.name },
    })
    return NextResponse.json(unit)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate satuan' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.unitMeasurement.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus satuan' }, { status: 500 })
  }
}
