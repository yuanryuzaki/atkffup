import { db } from '../src/lib/db'
import crypto from 'crypto'

async function main() {
  // Create roles
  const adminRole = await db.role.upsert({
    where: { name: 'admin' },
    update: {},
    create: { name: 'admin', displayName: 'Administrator', description: 'Full system access' }
  })
  const staffRole = await db.role.upsert({
    where: { name: 'staff' },
    update: {},
    create: { name: 'staff', displayName: 'Staff', description: 'Regular staff member' }
  })
  const approverRole = await db.role.upsert({
    where: { name: 'approver' },
    update: {},
    create: { name: 'approver', displayName: 'Approver', description: 'Can approve requests' }
  })
  const userRole = await db.role.upsert({
    where: { name: 'user' },
    update: {},
    create: { name: 'user', displayName: 'User', description: 'Basic user - can create and view own requests' }
  })

  // Create permissions
  const permNames = [
    'items.view', 'items.create', 'items.edit', 'items.delete',
    'categories.view', 'categories.create', 'categories.edit', 'categories.delete',
    'units.view', 'units.create', 'units.edit', 'units.delete',
    'suppliers.view', 'suppliers.create', 'suppliers.edit', 'suppliers.delete',
    'workunits.view', 'workunits.create', 'workunits.edit', 'workunits.delete',
    'stock.view', 'stock-in.create', 'stock-in.view',
    'stock-opname.create', 'stock-opname.approve',
    'requests.create', 'requests.view', 'requests.approve',
    'distributions.create', 'distributions.view',
    'reports.view',
    'users.view', 'users.create', 'users.edit', 'users.delete',
    'audit-log.view', 'notifications.view',
  ]

  for (const name of permNames) {
    await db.permission.upsert({
      where: { name },
      update: {},
      create: {
        name,
        displayName: name.split('.').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        module: name.split('.')[0]
      }
    })
  }

  // Give admin all permissions
  const allPerms = await db.permission.findMany()
  for (const perm of allPerms) {
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id }
    })
  }

  // Give approver specific permissions
  const approverPerms = await db.permission.findMany({
    where: { name: { in: ['items.view', 'stock.view', 'requests.view', 'requests.approve', 'distributions.create', 'distributions.view', 'reports.view', 'stock-opname.approve'] } }
  })
  for (const perm of approverPerms) {
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: approverRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: approverRole.id, permissionId: perm.id }
    })
  }

  // Give staff specific permissions
  const staffPerms = await db.permission.findMany({
    where: { name: { in: ['items.view', 'stock.view', 'requests.create', 'requests.view', 'reports.view'] } }
  })
  for (const perm of staffPerms) {
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: staffRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: staffRole.id, permissionId: perm.id }
    })
  }

  // Give user (basic) specific permissions
  const userPerms = await db.permission.findMany({
    where: { name: { in: ['items.view', 'requests.create', 'requests.view', 'reports.view'] } }
  })
  for (const perm of userPerms) {
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: userRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: userRole.id, permissionId: perm.id }
    })
  }

  // Create work units
  const wu1 = await db.workUnit.upsert({
    where: { code: 'TU' },
    update: {},
    create: { name: 'Tata Usaha', code: 'TU', headName: 'Siti Aminah' }
  })
  const wu2 = await db.workUnit.upsert({
    where: { code: 'KEU' },
    update: {},
    create: { name: 'Keuangan', code: 'KEU', headName: 'Budi Santoso' }
  })
  const wu3 = await db.workUnit.upsert({
    where: { code: 'UM' },
    update: {},
    create: { name: 'Umum', code: 'UM', headName: 'Dewi Lestari' }
  })

  // Create admin user
  const adminPass = crypto.createHash('sha256').update('admin123').digest('hex')
  await db.user.upsert({
    where: { email: 'admin@simpatik.id' },
    update: {},
    create: {
      email: 'admin@simpatik.id',
      password: adminPass,
      name: 'Administrator',
      nip: '000000001',
      phone: '081234567890',
      roleId: adminRole.id,
      workUnitId: wu1.id,
    }
  })

  // Create staff user
  const staffPass = crypto.createHash('sha256').update('staff123').digest('hex')
  await db.user.upsert({
    where: { email: 'staff@simpatik.id' },
    update: {},
    create: {
      email: 'staff@simpatik.id',
      password: staffPass,
      name: 'Budi Staff',
      nip: '000000002',
      phone: '081234567891',
      roleId: staffRole.id,
      workUnitId: wu2.id,
    }
  })

  // Create approver user
  const approverPass = crypto.createHash('sha256').update('approver123').digest('hex')
  await db.user.upsert({
    where: { email: 'approver@simpatik.id' },
    update: {},
    create: {
      email: 'approver@simpatik.id',
      password: approverPass,
      name: 'Pak Approver',
      nip: '000000003',
      phone: '081234567892',
      roleId: approverRole.id,
      workUnitId: wu3.id,
    }
  })

  // Create user (basic) user
  const userPass = crypto.createHash('sha256').update('user123').digest('hex')
  await db.user.upsert({
    where: { email: 'user@simpatik.id' },
    update: {},
    create: {
      email: 'user@simpatik.id',
      password: userPass,
      name: 'Dina User',
      nip: '000000004',
      phone: '081234567893',
      roleId: userRole.id,
      workUnitId: wu1.id,
    }
  })

  // Create categories
  const cats = [
    { name: 'Alat Tulis', code: 'AT' },
    { name: 'Kertas', code: 'KR' },
    { name: 'Perlengkapan Kantor', code: 'PK' },
    { name: 'Tinta & Toner', code: 'TT' },
    { name: 'Lem & Perekat', code: 'LP' },
    { name: 'Penghapus & Koreksi', code: 'PKR' },
    { name: 'Map & Folder', code: 'MF' },
    { name: 'Perlengkapan Gambar', code: 'PG' },
  ]
  for (const cat of cats) {
    await db.category.upsert({ where: { code: cat.code }, update: {}, create: cat })
  }

  // Create units
  const units = ['Buah', 'Rim', 'Pack', 'Dus', 'Lusin', 'Meter', 'Roll', 'Set', 'Pcs', 'Kaleng']
  for (const u of units) {
    await db.unitMeasurement.upsert({ where: { name: u }, update: {}, create: { name: u } })
  }

  // Create suppliers
  const suppliers = [
    { code: 'SUP001', name: 'CV Mitra Abadi', contactName: 'Andi', phone: '081100001', email: 'andi@mitra.co.id', address: 'Jl. Raya No. 1' },
    { code: 'SUP002', name: 'PT Sentosa Jaya', contactName: 'Benny', phone: '081100002', email: 'benny@sentosa.co.id', address: 'Jl. Sudirman No. 5' },
    { code: 'SUP003', name: 'Toko Berkah', contactName: 'Cahya', phone: '081100003', email: 'cahya@berkah.co.id', address: 'Jl. Diponegoro No. 10' },
  ]
  for (const s of suppliers) {
    await db.supplier.upsert({ where: { code: s.code }, update: {}, create: s })
  }

  // Create items
  const allCats = await db.category.findMany()
  const allUnits = await db.unitMeasurement.findMany()
  const atCat = allCats.find(c => c.code === 'AT')!
  const krCat = allCats.find(c => c.code === 'KR')!
  const pkCat = allCats.find(c => c.code === 'PK')!
  const ttCat = allCats.find(c => c.code === 'TT')!
  const buah = allUnits.find(u => u.name === 'Buah')!
  const rim = allUnits.find(u => u.name === 'Rim')!
  const pack = allUnits.find(u => u.name === 'Pack')!
  const dus = allUnits.find(u => u.name === 'Dus')!
  const lusin = allUnits.find(u => u.name === 'Lusin')!
  const roll = allUnits.find(u => u.name === 'Roll')!
  const set_ = allUnits.find(u => u.name === 'Set')!
  const pcs = allUnits.find(u => u.name === 'Pcs')!

  const items = [
    { code: 'ATK-001', name: 'Pulpen Pilot G2 0.5mm', categoryId: atCat.id, unitId: buah.id, brand: 'Pilot', minStock: 50, maxStock: 500, currentStock: 120, unitPrice: 15000 },
    { code: 'ATK-002', name: 'Pensil 2B Faber Castell', categoryId: atCat.id, unitId: buah.id, brand: 'Faber Castell', minStock: 100, maxStock: 1000, currentStock: 200, unitPrice: 5000 },
    { code: 'ATK-003', name: 'Penghapus Staedtler', categoryId: atCat.id, unitId: buah.id, brand: 'Staedtler', minStock: 50, maxStock: 300, currentStock: 30, unitPrice: 8000 },
    { code: 'ATK-004', name: 'Spidol Snowman', categoryId: atCat.id, unitId: buah.id, brand: 'Snowman', minStock: 30, maxStock: 200, currentStock: 0, unitPrice: 12000 },
    { code: 'ATK-005', name: 'Kertas HVS A4 70gsm', categoryId: krCat.id, unitId: rim.id, brand: 'Sinar Dunia', minStock: 20, maxStock: 200, currentStock: 75, unitPrice: 55000 },
    { code: 'ATK-006', name: 'Kertas HVS F4 70gsm', categoryId: krCat.id, unitId: rim.id, brand: 'Sinar Dunia', minStock: 15, maxStock: 150, currentStock: 8, unitPrice: 58000 },
    { code: 'ATK-007', name: 'Stapler HD-10', categoryId: pkCat.id, unitId: buah.id, brand: 'Joyko', minStock: 10, maxStock: 50, currentStock: 15, unitPrice: 35000 },
    { code: 'ATK-008', name: 'Isi Stapler No.10', categoryId: pkCat.id, unitId: pack.id, brand: 'Joyko', minStock: 30, maxStock: 200, currentStock: 20, unitPrice: 5000 },
    { code: 'ATK-009', name: 'Toner HP 83A', categoryId: ttCat.id, unitId: buah.id, brand: 'HP', minStock: 5, maxStock: 30, currentStock: 3, unitPrice: 850000 },
    { code: 'ATK-010', name: 'Tinta Printer Epson 003', categoryId: ttCat.id, unitId: buah.id, brand: 'Epson', minStock: 10, maxStock: 50, currentStock: 18, unitPrice: 65000 },
    { code: 'ATK-011', name: 'Lem UHU Stick', categoryId: atCat.id, unitId: buah.id, brand: 'UHU', minStock: 20, maxStock: 100, currentStock: 45, unitPrice: 12000 },
    { code: 'ATK-012', name: 'Amplop Putih C6', categoryId: pkCat.id, unitId: pack.id, brand: '-', minStock: 20, maxStock: 100, currentStock: 60, unitPrice: 25000 },
    { code: 'ATK-013', name: 'Map Plastik', categoryId: pkCat.id, unitId: buah.id, brand: '-', minStock: 50, maxStock: 300, currentStock: 150, unitPrice: 3500 },
    { code: 'ATK-014', name: 'Binder Clip', categoryId: pkCat.id, unitId: dus.id, brand: 'Joyko', minStock: 10, maxStock: 50, currentStock: 12, unitPrice: 25000 },
    { code: 'ATK-015', name: 'Gunting Joyko', categoryId: pkCat.id, unitId: buah.id, brand: 'Joyko', minStock: 15, maxStock: 50, currentStock: 5, unitPrice: 18000 },
  ]

  for (const item of items) {
    await db.item.upsert({ where: { code: item.code }, update: {}, create: item })
  }

  console.log('Seed completed successfully!')
}

main().catch(console.error)
