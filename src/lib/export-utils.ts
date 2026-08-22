import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { useAppStore } from '@/lib/store'

// ── Types ────────────────────────────────────────────────────────────────

export interface ExportColumn {
  header: string
  accessor: (row: Record<string, unknown>) => string | number
  width?: number
}

export interface ExportConfig {
  title: string
  subtitle?: string
  columns: ExportColumn[]
  data: Record<string, unknown>[]
  filename: string
  summaryRow?: Record<string, string | number>
}

// ── Helpers ──────────────────────────────────────────────────────────────

function formatRupiah(val: number): string {
  return 'Rp ' + val.toLocaleString('id-ID')
}

function getDateString(): string {
  const d = new Date()
  return d.toLocaleDateString('id-ID', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

/** Read current app settings from Zustand store */
function getAppInfo() {
  const s = useAppStore.getState().appSettings
  return {
    appName: s?.appName || 'SIMPATIK',
    institutionName: s?.institutionName || '',
  }
}

// ── PDF Export ───────────────────────────────────────────────────────────

export function exportPDF(config: ExportConfig) {
  const { appName, institutionName } = getAppInfo()
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  // ── Header ──
  const headerY = 15
  let startY: number

  if (institutionName) {
    // Two-line header: institution name + app name
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(institutionName, 14, headerY)

    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text(appName, 14, headerY + 7)

    // Green underline
    doc.setDrawColor(5, 150, 105)
    doc.setLineWidth(0.8)
    doc.line(14, headerY + 10, doc.internal.pageSize.getWidth() - 14, headerY + 10)

    // Report title
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(config.title, 14, headerY + 17)

    let currentY = headerY + 17
    if (config.subtitle) {
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(config.subtitle, 14, currentY + 5)
      currentY += 5
    }

    doc.setFontSize(8)
    doc.setFont('helvetica', 'italic')
    doc.text(`Dicetak: ${getDateString()}`, 14, currentY + 5)

    startY = currentY + 11
  } else {
    // Single-line header: app name only
    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text(appName, 14, headerY)

    // Green underline
    doc.setDrawColor(5, 150, 105)
    doc.setLineWidth(0.8)
    doc.line(14, headerY + 3, doc.internal.pageSize.getWidth() - 14, headerY + 3)

    // Report title
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(config.title, 14, headerY + 10)

    let currentY = headerY + 10
    if (config.subtitle) {
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(config.subtitle, 14, currentY + 5)
      currentY += 5
    }

    doc.setFontSize(8)
    doc.setFont('helvetica', 'italic')
    doc.text(`Dicetak: ${getDateString()}`, 14, currentY + 5)

    startY = currentY + 11
  }

  const head = [config.columns.map((c) => c.header)]
  const body = config.data.map((row) =>
    config.columns.map((col) => {
      const val = col.accessor(row)
      return typeof val === 'number' ? val : String(val ?? '')
    }),
  )

  // Add summary row if provided
  if (config.summaryRow) {
    const summaryValues = config.columns.map((col) => {
      const key = col.header
      return config.summaryRow![key] ?? ''
    })
    body.push(summaryValues as (string | number)[])
  }

  autoTable(doc, {
    head,
    body,
    startY,
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [5, 150, 105],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: config.columns.reduce(
      (acc, col, i) => {
        if (col.width) acc[i] = { cellWidth: col.width }
        return acc
      },
      {} as Record<number, { cellWidth: number }>,
    ),
    didParseCell(data) {
      if (config.summaryRow && data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = 'bold'
        data.cell.styles.fillColor = [241, 245, 249]
      }
    },
    margin: { left: 14, right: 14 },
  })

  doc.save(`${config.filename}.pdf`)
}

// ── Excel Export ─────────────────────────────────────────────────────────

export function exportExcel(config: ExportConfig) {
  const { appName, institutionName } = getAppInfo()

  // Build header rows for Excel
  const headerRows: (string | number)[][] = []

  // Row 1: App name
  headerRows.push([appName])

  // Row 2: Institution name (if exists)
  if (institutionName) {
    headerRows.push([institutionName])
  }

  // Row 3: Report title
  headerRows.push([config.title])
  if (config.subtitle) {
    headerRows.push([config.subtitle])
  }
  headerRows.push([`Dicetak: ${getDateString()}`])
  headerRows.push([]) // empty row separator

  const columnHeaders = config.columns.map((c) => c.header)
  const rows = config.data.map((row) =>
    config.columns.map((col) => {
      const val = col.accessor(row)
      return val ?? ''
    }),
  )

  // Add summary row
  if (config.summaryRow) {
    rows.push(
      config.columns.map((col) => config.summaryRow![col.header] ?? ''),
    )
  }

  const ws = XLSX.utils.aoa_to_sheet([headerRows[0], ...headerRows.slice(1), columnHeaders, ...rows])

  // Merge header cells across all columns
  const totalCols = config.columns.length
  ws['!merges'] = []
  headerRows.forEach((_, idx) => {
    ws['!merges'].push({ s: { r: idx, c: 0 }, e: { r: idx, c: totalCols - 1 } })
  })

  // Set column widths
  ws['!cols'] = config.columns.map((col) => ({
    wch: col.width ? Math.round(col.width / 2) : 15,
  }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, config.title.substring(0, 31))
  XLSX.writeFile(wb, `${config.filename}.xlsx`)
}

// ── Print Export ─────────────────────────────────────────────────────────

export function exportPrint(config: ExportConfig) {
  const { appName, institutionName } = getAppInfo()
  const head = config.columns.map((c) => c.header)
  const rows = config.data.map((row) =>
    config.columns.map((col) => {
      const val = col.accessor(row)
      return String(val ?? '')
    }),
  )

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${config.title} - ${appName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #1e293b; }
    .header { margin-bottom: 20px; border-bottom: 2px solid #059669; padding-bottom: 12px; }
    .header .institution { font-size: 11px; color: #64748b; margin-bottom: 2px; }
    .header h1 { font-size: 18px; color: #059669; margin-bottom: 4px; }
    .header h2 { font-size: 14px; font-weight: 600; color: #334155; margin-bottom: 2px; }
    .header p { font-size: 11px; color: #64748b; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background-color: #059669; color: white; padding: 8px 10px; text-align: left; font-weight: 600; }
    th.text-right { text-align: right; }
    td { padding: 6px 10px; border-bottom: 1px solid #e2e8f0; }
    td.text-right { text-align: right; }
    tr:nth-child(even) { background-color: #f8fafc; }
    tr.summary-row { background-color: #f1f5f9; font-weight: bold; }
    .footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #94a3b8; }
    @media print {
      body { padding: 10px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    ${institutionName ? `<p class="institution">${institutionName}</p>` : ''}
    <h1>${appName}</h1>
    <h2>${config.title}</h2>
    ${config.subtitle ? `<p>${config.subtitle}</p>` : ''}
    <p>Dicetak: ${getDateString()}</p>
  </div>
  <table>
    <thead>
      <tr>${head
        .map(
          (h, i) =>
            `<th class="${
              i >= head.length - 3 ? 'text-right' : ''
            }">${h}</th>`,
        )
        .join('')}</tr>
    </thead>
    <tbody>
      ${rows
        .map(
          (row, ri) =>
            `<tr class="${
              config.summaryRow && ri === rows.length - 1
                ? 'summary-row'
                : ''
            }">${row
              .map(
                (cell, ci) =>
                  `<td class="${
                    ci >= row.length - 3 ? 'text-right' : ''
                  }">${cell}</td>`,
              )
              .join('')}</tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <div class="footer">
    <p>Laporan ini digenerate otomatis oleh ${appName}</p>
  </div>
  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`

  const printWindow = window.open('', '_blank')
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
  }
}

export { formatRupiah }
