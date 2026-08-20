import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    const units = await db.unitMeasurement.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { items: true } } },
    })
    return NextResponse.json(units)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data satuan' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const unit = await db.unitMeasurement.create({ data: { name: body.name } })
    return NextResponse.json(unit, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat satuan' }, { status: 500 })
  }
}
