import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const req = await db.request.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        workUnit: true,
        details: { include: { item: { include: { category: true, unit: true } } } },
        approvals: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } },
      },
    })
    if (!req) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    return NextResponse.json(req)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data permintaan' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()

    // Only allow canceling (DIBATALKAN)
    if (body.status === 'DIBATALKAN') {
      const existing = await db.request.findUnique({ where: { id } })
      if (!existing) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
      if (!['DIAJUKAN', 'DRAFT'].includes(existing.status)) {
        return NextResponse.json({ error: 'Permintaan tidak dapat dibatalkan' }, { status: 400 })
      }

      const updated = await db.request.update({
        where: { id },
        data: { status: 'DIBATALKAN' },
      })

      await db.auditLog.create({
        data: {
          userId: body.userId || null,
          activity: 'CANCEL',
          module: 'REQUEST',
          transactionId: id,
          detail: `Membatalkan permintaan ${existing.requestNo}`,
        },
      })

      return NextResponse.json(updated)
    }

    // Generic update for other fields
    const updated = await db.request.update({
      where: { id },
      data: {
        ...(body.purpose !== undefined && { purpose: body.purpose }),
        ...(body.notes !== undefined && { notes: body.notes }),
      },
    })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate permintaan' }, { status: 500 })
  }
}