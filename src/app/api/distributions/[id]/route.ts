import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const distribution = await db.distribution.findUnique({
      where: { id },
      include: {
        request: {
          include: {
            user: { select: { id: true, name: true } },
            workUnit: { select: { id: true, name: true } },
            details: { include: { item: { select: { name: true, code: true } } } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
        workUnit: { select: { id: true, name: true } },
        details: {
          include: {
            item: { include: { category: true, unit: true } },
          },
        },
      },
    })
    if (!distribution) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(distribution)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data distribusi' }, { status: 500 })
  }
}
