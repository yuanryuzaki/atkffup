import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    if (!itemId) return NextResponse.json({ error: 'itemId wajib diisi' }, { status: 400 })

    const item = await db.item.findUnique({
      where: { id: itemId },
      select: { id: true, name: true, code: true, currentStock: true, unit: { select: { name: true } } },
    })
    if (!item) return NextResponse.json({ error: 'Barang tidak ditemukan' }, { status: 404 })

    const transactions = await db.stockTransaction.findMany({
      where: { itemId },
      orderBy: { createdAt: 'asc' },
    })

    // Transform into the format expected by the frontend
    const typeLabels: Record<string, string> = {
      IN: 'Barang Masuk',
      OUT: 'Barang Keluar',
      ADJUSTMENT: 'Penyesuaian Stok',
    }

    const entries = transactions.map((tx) => ({
      date: tx.createdAt.toISOString(),
      transactionType: typeLabels[tx.type] || tx.type,
      quantityIn: tx.type === 'IN' || tx.type === 'ADJUSTMENT' && tx.newStock > tx.previousStock ? tx.quantity : 0,
      quantityOut: tx.type === 'OUT' || (tx.type === 'ADJUSTMENT' && tx.newStock < tx.previousStock) ? tx.quantity : 0,
      balance: tx.newStock,
    }))

    return NextResponse.json({
      item,
      transactions: entries,
      currentBalance: item.currentStock,
    })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data kartu stok' }, { status: 500 })
  }
}
