import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const unit = await db.workUnit.findUnique({
      where: { id },
      include: { _count: { select: { users: true, requests: true, distributions: true } } },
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
    const unit = await db.workUnit.update({
      where: { id },
      data: {
        name: body.name,
        code: body.code,
        description: body.description ?? undefined,
        headName: body.headName ?? undefined,
        isActive: body.isActive ?? true,
      },
    })
    return NextResponse.json(unit)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate unit kerja' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.workUnit.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus unit kerja' }, { status: 500 })
  }
}
