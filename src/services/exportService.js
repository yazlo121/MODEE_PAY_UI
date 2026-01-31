import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import * as XLSX from "xlsx"
import html2canvas from "html2canvas"

const LOG_LIMIT_OPTIONS = [100, 500, 1000]

/**
 * Apply limit to filtered logs: number or null for "all"
 */
export function applyLogLimit(data, limit) {
  if (limit == null || limit === "all") return data
  const n = typeof limit === "number" ? limit : parseInt(limit, 10)
  return Array.isArray(data) ? data.slice(0, isNaN(n) ? data.length : n) : []
}

/**
 * Export logs to CSV and trigger download
 */
export function exportLogsToCSV(data, filename = "logs-export.csv") {
  if (!data || !data.length) return
  const headers = ["id", "severity_text", "scope_name", "timestamp", "body"]
  const rows = data.map((r) =>
    headers.map((h) => {
      const v = r[h]
      const str = v == null ? "" : String(v)
      return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str
    })
  )
  const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n")
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
  downloadBlob(blob, filename)
}

/**
 * Export logs to Excel and trigger download
 */
export function exportLogsToExcel(data, filename = "logs-export.xlsx") {
  if (!data || !data.length) return
  const headers = ["id", "severity_text", "scope_name", "timestamp", "body"]
  const rows = data.map((r) => headers.map((h) => r[h] ?? ""))
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Logs")
  XLSX.writeFile(wb, filename)
}

/**
 * Export logs to PDF and trigger download
 */
export function exportLogsToPDF(data, filename = "logs-export.pdf") {
  if (!data || !data.length) return
  const doc = new jsPDF({ orientation: "landscape" })
  doc.setFontSize(14)
  doc.text("Log Entries Export", 14, 15)
  doc.setFontSize(10)
  doc.text(`Generated: ${new Date().toLocaleString()} | Total rows: ${data.length}`, 14, 22)
  const headers = [["ID", "Severity", "Scope", "Timestamp", "Body"]]
  const rows = data.map((r) => [
    String(r.id ?? ""),
    String(r.severity_text ?? ""),
    String(r.scope_name ?? "").substring(0, 30),
    new Date(r.timestamp).toLocaleString(),
    String(r.body ?? "").substring(0, 50),
  ])
  autoTable(doc, {
    head: headers,
    body: rows,
    startY: 28,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [120, 47, 36] },
  })
  doc.save(filename)
}

/**
 * Export dashboard KPIs and summary as PDF (based on provided kpiData and chartData)
 */
export function exportDashboardToPDF(kpiData, chartData, timeRangeLabel, filename = "dashboard-export.pdf") {
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text("Dashboard Export", 14, 20)
  doc.setFontSize(10)
  doc.text(`Generated: ${new Date().toLocaleString()} | Period: ${timeRangeLabel}`, 14, 28)
  doc.setFontSize(12)
  doc.text("KPIs", 14, 40)
  doc.setFontSize(10)
  doc.text(`Total Log Entries: ${kpiData?.totalRecords ?? 0}`, 14, 48)
  doc.text(`Logs in Period: ${kpiData?.recordsInRange ?? 0}`, 14, 54)
  doc.text(`INFO: ${kpiData?.infoCount ?? 0} | ERROR: ${kpiData?.errorCount ?? 0}`, 14, 60)
  doc.text(`Error Rate: ${kpiData?.errorRate ?? 0}%`, 14, 66)
  doc.text(`Avg per Hour: ${kpiData?.avgPerHour ?? 0}`, 14, 72)
  if (chartData && chartData.length) {
    doc.text("Chart data (last 10 points)", 14, 84)
    autoTable(doc, {
      head: [["Date", "Total", "Errors"]],
      body: chartData.slice(-10).map((d) => [d.date, String(d.total), String(d.error)]),
      startY: 88,
      styles: { fontSize: 8 },
    })
  }
  doc.save(filename)
}

/**
 * Export dashboard including graphs by capturing the DOM element with html2canvas
 */
export async function exportDashboardToPDFWithCharts(containerElement, filename = "dashboard-export.pdf") {
  if (!containerElement) return
  const canvas = await html2canvas(containerElement, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
  })
  const imgData = canvas.toDataURL("image/png")
  const doc = new jsPDF("p", "mm", "a4")
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const margin = 5
  const w = pageW - margin * 2
  const h = pageH - margin * 2
  const imgW = canvas.width
  const imgH = canvas.height
  const ratio = Math.min(w / imgW, h / imgH)
  const drawW = imgW * ratio
  const drawH = imgH * ratio
  doc.addImage(imgData, "PNG", margin, margin, drawW, drawH)
  doc.save(filename)
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
