import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import * as crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email dan password wajib diisi' }, { status: 400 })
    }
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex')
    const user = await db.user.findUnique({
      where: { email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        workUnit: true,
      },
    })
    if (!user || user.password !== hashedPassword) {
      return NextResponse.json({ error: 'Email atau password salah' }, { status: 401 })
    }
    if (!user.isActive) {
      return NextResponse.json({ error: 'Akun tidak aktif' }, { status: 403 })
    }
    const permissions = user.role.permissions.map((rp) => rp.permission.name)
    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      nip: user.nip,
      phone: user.phone,
      avatar: user.avatar,
      roleId: user.roleId,
      roleName: user.role.displayName,
      workUnitId: user.workUnitId,
      workUnitName: user.workUnit?.name,
      permissions,
    }
    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    await db.auditLog.create({
      data: {
        userId: user.id,
        activity: 'Login',
        module: 'Auth',
        ipAddress: request.headers.get('x-forwarded-for') || '',
        userAgent: request.headers.get('user-agent') || '',
      },
    })
    return NextResponse.json({ user: userData })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan server' }, { status: 500 })
  }
}
