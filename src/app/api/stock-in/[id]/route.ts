import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const stockIn = await db.stockIn.findUnique({
      where: { id },
      include: {
        supplier: true,
        user: { select: { id: true, name: true, email: true } },
        details: {
          include: {
            item: { include: { category: true, unit: true } },
          },
        },
      },
    })
    if (!stockIn) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(stockIn)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data barang masuk' }, { status: 500 })
  }
}
