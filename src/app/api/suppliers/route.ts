import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''

    const where: Record<string, unknown> = {}
    if (search) {
      ;(where as Record<string, unknown>).OR = [
        { name: { contains: search } },
        { code: { contains: search } },
        { contactName: { contains: search } },
      ]
    }

    const suppliers = await db.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { _count: { select: { stockIns: true } } },
    })
    return NextResponse.json(suppliers)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data supplier' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const supplier = await db.supplier.create({
      data: {
        code: body.code,
        name: body.name,
        contactName: body.contactName || null,
        phone: body.phone || null,
        email: body.email || null,
        address: body.address || null,
        npwp: body.npwp || null,
        notes: body.notes || null,
      },
    })
    return NextResponse.json(supplier, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat supplier' }, { status: 500 })
  }
}
