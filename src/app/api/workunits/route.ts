import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    const units = await db.workUnit.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { users: true, requests: true } } },
    })
    return NextResponse.json(units)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data unit kerja' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const unit = await db.workUnit.create({
      data: {
        name: body.name,
        code: body.code,
        description: body.description || null,
        headName: body.headName || null,
      },
    })
    return NextResponse.json(unit, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat unit kerja' }, { status: 500 })
  }
}
