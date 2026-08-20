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

    // Build running balance by replaying from 0
    let runningBalance = 0
    const transactionsWithBalance = transactions.map((tx) => {
      if (tx.type === 'IN') {
        runningBalance = tx.newStock
      } else if (tx.type === 'OUT') {
        runningBalance = tx.newStock
      } else if (tx.type === 'ADJUSTMENT') {
        runningBalance = tx.newStock
      }
      return {
        ...tx,
        balance: runningBalance,
      }
    })

    return NextResponse.json({
      item,
      transactions: transactionsWithBalance,
      currentBalance: item.currentStock,
    })
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data kartu stok' }, { status: 500 })
  }
}
