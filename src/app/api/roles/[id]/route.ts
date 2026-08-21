import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const role = await db.role.findUnique({
      where: { id },
      include: {
        permissions: {
          select: {
            permissionId: true,
            permission: { select: { id: true, name: true, displayName: true, module: true } },
          },
        },
        _count: { select: { users: true } },
      },
    })
    if (!role) return NextResponse.json({ error: 'Role tidak ditemukan' }, { status: 404 })

    return NextResponse.json({
      id: role.id,
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      userCount: role._count.users,
      permissionCount: role.permissions.length,
      permissions: role.permissions.map((rp) => rp.permission),
    })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data role' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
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

    const existing = await db.role.findFirst({
      where: { name: name.trim(), NOT: { id } },
    })
    if (existing) {
      return NextResponse.json({ error: 'Nama role sudah digunakan' }, { status: 409 })
    }

    // Delete existing role-permission links and re-create
    await db.$transaction([
      db.rolePermission.deleteMany({ where: { roleId: id } }),
      db.role.update({
        where: { id },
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
      }),
    ])

    const updated = await db.role.findUnique({
      where: { id },
      include: {
        permissions: {
          select: {
            permissionId: true,
            permission: { select: { id: true, name: true, displayName: true, module: true } },
          },
        },
      },
    })

    return NextResponse.json({
      id: updated!.id,
      name: updated!.name,
      displayName: updated!.displayName,
      description: updated!.description,
      createdAt: updated!.createdAt,
      updatedAt: updated!.updatedAt,
      permissions: updated!.permissions.map((rp) => rp.permission),
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Gagal mengupdate role' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const role = await db.role.findUnique({
      where: { id },
      include: { _count: { select: { users: true } } },
    })

    if (!role) {
      return NextResponse.json({ error: 'Role tidak ditemukan' }, { status: 404 })
    }

    if (role._count.users > 0) {
      return NextResponse.json(
        { error: `Role tidak dapat dihapus karena masih digunakan oleh ${role._count.users} pengguna` },
        { status: 400 },
      )
    }

    await db.role.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus role' }, { status: 500 })
  }
}
