import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    const pending = await db.request.findMany({
      where: { status: 'DIAJUKAN' },
      orderBy: { date: 'asc' },
      include: {
        user: { select: { id: true, name: true } },
        workUnit: { select: { id: true, name: true } },
        details: {
          include: {
            item: { select: { id: true, name: true, code: true, currentStock: true, unit: { select: { name: true } } } },
          },
        },
      },
    })
    return NextResponse.json(pending)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data persetujuan' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { requestId, userId, status: approvalStatus, notes } = body

    // Create approval record
    await db.requestApproval.create({
      data: {
        requestId,
        userId,
        status: approvalStatus,
        notes: notes || null,
      },
    })

    // Update request status
    const newStatus = approvalStatus === 'APPROVED' ? 'DISETUJUI' : 'DITOLAK'
    await db.request.update({
      where: { id: requestId },
      data: {
        status: newStatus,
        approvedAt: approvalStatus === 'APPROVED' ? new Date() : undefined,
      },
    })

    // If approved, set approvedQty = requested qty
    if (approvalStatus === 'APPROVED') {
      const details = await db.requestDetail.findMany({ where: { requestId } })
      for (const d of details) {
        await db.requestDetail.update({ where: { id: d.id }, data: { approvedQty: d.quantity } })
      }
    }

    // Notify requester
    const req = await db.request.findUnique({
      where: { id: requestId },
      include: { user: true },
    })
    if (req) {
      await db.notification.create({
        data: {
          userId: req.userId,
          title: `Permintaan ${newStatus === 'DISETUJUI' ? 'Disetujui' : 'Ditolak'}`,
          message: `Permintaan ${req.requestNo} telah ${newStatus === 'DISETUJUI' ? 'disetujui' : 'ditolak'}`,
          type: newStatus === 'DISETUJUI' ? 'SUCCESS' : 'WARNING',
        },
      })
    }

    await db.auditLog.create({
      data: {
        userId,
        activity: approvalStatus,
        module: 'APPROVAL',
        transactionId: requestId,
        detail: `${approvalStatus} request ${requestId}`,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal memproses persetujuan' }, { status: 500 })
  }
}
