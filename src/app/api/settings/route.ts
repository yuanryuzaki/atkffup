import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

// GET /api/settings — return first (and only) row, create default if missing
export async function GET() {
  try {
    let setting = await db.appSetting.findFirst()
    if (!setting) {
      setting = await db.appSetting.create({ data: {} })
    }
    return NextResponse.json(setting)
  } catch (error) {
    console.error('GET /api/settings error:', error)
    return NextResponse.json({ error: 'Gagal memuat pengaturan' }, { status: 500 })
  }
}

// PUT /api/settings — upsert settings
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { appName, institutionName, logoUrl, version, developer } = body

    // Validate
    if (appName !== undefined && typeof appName !== 'string') {
      return NextResponse.json({ error: 'Nama Aplikasi tidak valid' }, { status: 400 })
    }

    let setting = await db.appSetting.findFirst()
    if (setting) {
      setting = await db.appSetting.update({
        where: { id: setting.id },
        data: {
          ...(appName !== undefined && { appName: String(appName).trim() }),
          ...(institutionName !== undefined && { institutionName: String(institutionName).trim() }),
          ...(logoUrl !== undefined && { logoUrl: String(logoUrl).trim() }),
          ...(version !== undefined && { version: String(version).trim() }),
          ...(developer !== undefined && { developer: String(developer).trim() }),
        },
      })
    } else {
      setting = await db.appSetting.create({
        data: {
          ...(appName && { appName: String(appName).trim() }),
          ...(institutionName && { institutionName: String(institutionName).trim() }),
          ...(logoUrl !== undefined && { logoUrl: String(logoUrl).trim() }),
          ...(version && { version: String(version).trim() }),
          ...(developer !== undefined && { developer: String(developer).trim() }),
        },
      })
    }

    return NextResponse.json(setting)
  } catch (error) {
    console.error('PUT /api/settings error:', error)
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan' }, { status: 500 })
  }
}
