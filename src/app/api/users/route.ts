import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex')
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const where: Record<string, unknown> = {}
    if (search) {
      ;(where as Record<string, unknown>).OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { nip: { contains: search } },
      ]
    }

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          email: true,
          name: true,
          nip: true,
          phone: true,
          avatar: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          role: { select: { id: true, name: true, displayName: true } },
          workUnit: { select: { id: true, name: true, code: true } },
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.user.count({ where }),
    ])

    return NextResponse.json({ data: users, total, page, pageSize })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data pengguna' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const user = await db.user.create({
      data: {
        email: body.email,
        password: hashPassword(body.password),
        name: body.name,
        nip: body.nip || null,
        phone: body.phone || null,
        avatar: body.avatar || null,
        roleId: body.roleId,
        workUnitId: body.workUnitId || null,
      },
      include: {
        role: { select: { id: true, name: true, displayName: true } },
        workUnit: { select: { id: true, name: true, code: true } },
      },
    })
    // Don't return password hash
    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat pengguna' }, { status: 500 })
  }
}
