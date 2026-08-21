import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    const [roles, allPermissions] = await Promise.all([
      db.role.findMany({
        orderBy: { name: 'asc' },
        include: {
          permissions: {
            select: {
              permissionId: true,
              permission: { select: { id: true, name: true, displayName: true, module: true } },
            },
          },
          _count: { select: { users: true } },
        },
      }),
      db.permission.findMany({ orderBy: [{ module: 'asc' }, { name: 'asc' }] }),
    ])

    const data = roles.map((role) => ({
      id: role.id,
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      userCount: role._count.users,
      permissionCount: role.permissions.length,
      permissions: role.permissions.map((rp) => rp.permission),
    }))

    return NextResponse.json({ data, allPermissions })
  } catch (error) {
    console.error('GET /api/roles error:', error)
    return NextResponse.json({ error: 'Gagal memuat data role' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, displayName, description, permissionIds } = body as {
      name: string
      displayName: string
      description?: string
      permissionIds?: string[]
    }

    if (!name?.trim() || !displayName?.trim()) {
      return NextResponse.json({ error: 'Nama dan nama tampilan wajib diisi' }, { status: 400 })
    }

    const existing = await db.role.findUnique({ where: { name: name.trim() } })
    if (existing) {
      return NextResponse.json({ error: 'Nama role sudah ada' }, { status: 409 })
    }

    const role = await db.role.create({
      data: {
        name: name.trim(),
        displayName: displayName.trim(),
        description: description?.trim() || null,
        permissions: permissionIds?.length
          ? {
              create: permissionIds.map((permissionId: string) => ({ permissionId })),
            }
          : undefined,
      },
      include: {
        permissions: {
          select: {
            permissionId: true,
            permission: { select: { id: true, name: true, displayName: true, module: true } },
          },
        },
      },
    })

    return NextResponse.json(
      {
        id: role.id,
        name: role.name,
        displayName: role.displayName,
        description: role.description,
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
        permissions: role.permissions.map((rp) => rp.permission),
      },
      { status: 201 },
    )
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal membuat role' }, { status: 500 })
  }
}
