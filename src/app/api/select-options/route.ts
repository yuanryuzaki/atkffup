import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    if (!type) return NextResponse.json({ error: 'type wajib diisi' }, { status: 400 })

    let options: { id: string; label: string }[] = []

    if (type === 'items') {
      const items = await db.item.findMany({
        where: { isActive: true },
        select: { id: true, name: true, code: true },
        orderBy: { name: 'asc' },
      })
      options = items.map((i) => ({ id: i.id, label: `${i.code} - ${i.name}` }))
    } else if (type === 'categories') {
      const cats = await db.category.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      })
      options = cats.map((c) => ({ id: c.id, label: c.name }))
    } else if (type === 'units') {
      const units = await db.unitMeasurement.findMany({
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      })
      options = units.map((u) => ({ id: u.id, label: u.name }))
    } else if (type === 'suppliers') {
      const suppliers = await db.supplier.findMany({
        where: { isActive: true },
        select: { id: true, name: true, code: true },
        orderBy: { name: 'asc' },
      })
      options = suppliers.map((s) => ({ id: s.id, label: `${s.code} - ${s.name}` }))
    } else if (type === 'workunits') {
      const wus = await db.workUnit.findMany({
        where: { isActive: true },
        select: { id: true, name: true, code: true },
        orderBy: { name: 'asc' },
      })
      options = wus.map((w) => ({ id: w.id, label: `${w.code} - ${w.name}` }))
    } else if (type === 'roles') {
      const roles = await db.role.findMany({
        select: { id: true, displayName: true },
        orderBy: { displayName: 'asc' },
      })
      options = roles.map((r) => ({ id: r.id, label: r.displayName }))
    } else if (type === 'users') {
      const users = await db.user.findMany({
        where: { isActive: true },
        select: { id: true, name: true, nip: true },
        orderBy: { name: 'asc' },
      })
      options = users.map((u) => ({ id: u.id, label: u.nip ? `${u.name} (${u.nip})` : u.name }))
    } else {
      return NextResponse.json({ error: 'Tipe tidak dikenal' }, { status: 400 })
    }

    return NextResponse.json(options)
  } catch {
    return NextResponse.json({ error: 'Gagal memuat opsi' }, { status: 500 })
  }
}
