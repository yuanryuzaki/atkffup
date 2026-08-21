import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const workUnitId = searchParams.get('workUnitId') || ''
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (workUnitId) where.workUnitId = workUnitId
    if (search) {
      ;(where as Record<string, unknown>).OR = [
        { requestNo: { contains: search } },
        { user: { name: { contains: search } } },
      ]
    }

    const [requests, total] = await Promise.all([
      db.request.findMany({
        where,
        orderBy: { date: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          workUnit: { select: { id: true, name: true } },
          details: { include: { item: { select: { id: true, name: true, code: true, unit: { select: { name: true } } } } } },
          _count: { select: { details: true } },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.request.count({ where }),
    ])

    return NextResponse.json({ data: requests, total, page, pageSize })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data permintaan' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, workUnitId, date, purpose, notes, details } = body

    // Generate code: REQ-YYYY-NNNNNN
    const year = new Date().getFullYear()
    const prefix = `REQ-${year}-`
    const lastReq = await db.request.findFirst({
      where: { requestNo: { startsWith: prefix } },
      orderBy: { requestNo: 'desc' },
      select: { requestNo: true },
    })
    const lastNum = lastReq?.requestNo
      ? parseInt(lastReq.requestNo.replace(prefix, ''))
      : 0
    const requestNo = `${prefix}${String(lastNum + 1).padStart(6, '0')}`

    const request = await db.request.create({
      data: {
        requestNo,
        userId,
        workUnitId,
        date: new Date(date),
        purpose: purpose || null,
        notes: notes || null,
        status: 'DIAJUKAN',
        details: {
          create: details.map((d: { itemId: string; quantity: number; notes?: string }) => ({
            itemId: d.itemId,
            quantity: d.quantity,
            notes: d.notes || null,
          })),
        },
      },
      include: {
        user: { select: { id: true, name: true } },
        workUnit: { select: { id: true, name: true } },
        details: { include: { item: { select: { name: true, code: true } } } },
      },
    })

    await db.notification.create({
      data: {
        userId,
        title: 'Permintaan Dibuat',
        message: `Permintaan ${requestNo} berhasil diajukan`,
        type: 'INFO',
      },
    })

    await db.auditLog.create({
      data: {
        userId,
        activity: 'CREATE',
        module: 'REQUEST',
        transactionId: request.id,
        detail: requestNo,
      },
    })

    return NextResponse.json(request, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat permintaan' }, { status: 500 })
  }
}
