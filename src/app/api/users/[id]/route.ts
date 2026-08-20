import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex')
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await db.user.findUnique({
      where: { id },
      include: {
        role: { select: { id: true, name: true, displayName: true, description: true } },
        workUnit: true,
      },
    })
    if (!user) return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 })
    // Don't return password hash
    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data pengguna' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()

    const data: Record<string, unknown> = {
      email: body.email,
      name: body.name,
      nip: body.nip ?? null,
      phone: body.phone ?? null,
      avatar: body.avatar ?? null,
      roleId: body.roleId,
      workUnitId: body.workUnitId ?? null,
      isActive: body.isActive ?? true,
    }

    // Only hash password if provided and not empty
    if (body.password && body.password.trim()) {
      data.password = hashPassword(body.password)
    }

    const user = await db.user.update({
      where: { id },
      data,
      include: {
        role: { select: { id: true, name: true, displayName: true } },
        workUnit: { select: { id: true, name: true, code: true } },
      },
    })

    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch {
    return NextResponse.json({ error: 'Gagal mengupdate pengguna' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await db.user.update({ where: { id }, data: { isActive: false } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus pengguna' }, { status: 500 })
  }
}
