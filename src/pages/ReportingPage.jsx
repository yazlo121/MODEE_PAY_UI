import React, { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useToast } from "../contexts/ToastContext"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Label } from "../components/ui/label"
import { Input } from "../components/ui/input"
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group"
import { Select, SelectTrigger, SelectContent, SelectItem } from "../components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog"
import { FileBarChart, Calendar, FileText, LayoutDashboard, Play, Pencil, Trash2, Loader2 } from "lucide-react"
import { cn } from "../lib/utils"
import { generateMockData } from "../services/mockDataService"
import { exportLogsToPDF, exportLogsToCSV, exportLogsToExcel } from "../services/exportService"

const STORAGE_KEY = "modee-pay-reports"

const SCHEDULE_OPTIONS = [
  { value: "one-time", label: "One-time" },
  { value: "scheduled", label: "Scheduled" },
]

const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
]

const DAYS_OF_WEEK = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
]

const CONTENT_OPTIONS = [
  { value: "logs", label: "Logs only", description: "Export log entries only (PDF, Excel, or CSV)" },
  { value: "dashboard", label: "Dashboard only", description: "Export KPIs and charts only (PDF)" },
  { value: "both", label: "Both (Logs + Dashboard)", description: "Single PDF: dashboard first page, then logs" },
]

const LOGS_FORMAT_OPTIONS = [
  { value: "pdf", label: "PDF" },
  { value: "excel", label: "Excel" },
  { value: "csv", label: "CSV" },
]

/** Format time "09:00" -> "9:00 AM" */
function formatTimeDisplay(timeStr) {
  if (!timeStr) return ""
  const [h, m] = timeStr.split(":").map(Number)
  const hour = h % 12 || 12
  const ampm = h < 12 ? "AM" : "PM"
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`
}

/** Human-readable schedule description */
function formatScheduleDescription(scheduleConfig) {
  if (!scheduleConfig || !scheduleConfig.time) return "Scheduled"
  const timeStr = formatTimeDisplay(scheduleConfig.time)
  if (scheduleConfig.frequency === "daily") return `Daily at ${timeStr}`
  if (scheduleConfig.frequency === "weekly" && scheduleConfig.dayOfWeek != null) {
    const day = DAYS_OF_WEEK.find((d) => d.value === String(scheduleConfig.dayOfWeek))
    return `Every ${day?.label ?? "day"} at ${timeStr}`
  }
  if (scheduleConfig.frequency === "monthly" && scheduleConfig.dayOfMonth != null) {
    const n = scheduleConfig.dayOfMonth
    const suffix = n === 1 || n === 21 || n === 31 ? "st" : n === 2 || n === 22 ? "nd" : n === 3 || n === 23 ? "rd" : "th"
    return `Monthly on the ${n}${suffix} at ${timeStr}`
  }
  return `Scheduled at ${timeStr}`
}

function loadReportsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveReportsToStorage(reports) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
  } catch (_) {}
}

function ReportingPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [reportName, setReportName] = useState("")
  const [schedule, setSchedule] = useState("one-time")
  const [content, setContent] = useState("logs")
  const [logsFormat, setLogsFormat] = useState("pdf")
  const [scheduleFrequency, setScheduleFrequency] = useState("daily")
  const [scheduleTime, setScheduleTime] = useState("09:00")
  const [scheduleDayOfWeek, setScheduleDayOfWeek] = useState("1")
  const [scheduleDayOfMonth, setScheduleDayOfMonth] = useState("1")
  const [savedReports, setSavedReports] = useState([])
  const [editingReportId, setEditingReportId] = useState(null)
  const [deleteConfirmReport, setDeleteConfirmReport] = useState(null)
  const [exportingReportId, setExportingReportId] = useState(null)

  useEffect(() => {
    setSavedReports(loadReportsFromStorage())
  }, [])

  const persistReports = useCallback((reports) => {
    setSavedReports(reports)
    saveReportsToStorage(reports)
  }, [])

  const resetForm = useCallback(() => {
    setReportName("")
    setSchedule("one-time")
    setContent("logs")
    setLogsFormat("pdf")
    setScheduleFrequency("daily")
    setScheduleTime("09:00")
    setScheduleDayOfWeek("1")
    setScheduleDayOfMonth("1")
    setEditingReportId(null)
  }, [])

  const populateFormForReport = useCallback((report) => {
    setReportName(report.name || "")
    setSchedule(report.schedule || "one-time")
    setContent(report.content || "logs")
    setLogsFormat(report.logsFormat || "pdf")
    const config = report.scheduleConfig
    if (config) {
      setScheduleFrequency(config.frequency || "daily")
      setScheduleTime(config.time || "09:00")
      setScheduleDayOfWeek(config.dayOfWeek != null ? String(config.dayOfWeek) : "1")
      setScheduleDayOfMonth(config.dayOfMonth != null ? String(config.dayOfMonth) : "1")
    } else {
      setScheduleFrequency("daily")
      setScheduleTime("09:00")
      setScheduleDayOfWeek("1")
      setScheduleDayOfMonth("1")
    }
    setEditingReportId(report.id)
  }, [])

  const handleCreateOrUpdateReport = () => {
    const scheduleConfig =
      schedule === "scheduled"
        ? {
            frequency: scheduleFrequency,
            time: scheduleTime,
            dayOfWeek: scheduleFrequency === "weekly" ? parseInt(scheduleDayOfWeek, 10) : undefined,
            dayOfMonth: scheduleFrequency === "monthly" ? parseInt(scheduleDayOfMonth, 10) : undefined,
          }
        : null
    if (editingReportId) {
      const existing = savedReports.find((r) => r.id === editingReportId)
      if (!existing) return
      const updated = {
        ...existing,
        name: reportName || existing.name,
        schedule,
        content,
        logsFormat: content === "logs" ? logsFormat : undefined,
        scheduleConfig,
        updatedAt: new Date().toISOString(),
      }
      persistReports(savedReports.map((r) => (r.id === editingReportId ? updated : r)))
      resetForm()
      toast.success("Report updated")
      return
    }
    const report = {
      id: Date.now(),
      name: reportName || `Report ${savedReports.length + 1}`,
      schedule,
      content,
      logsFormat: content === "logs" ? logsFormat : undefined,
      scheduleConfig,
      createdAt: new Date().toISOString(),
    }
    persistReports([...savedReports, report])
    resetForm()
    toast.success("Report saved")
  }

  const handleEditReport = (report) => {
    populateFormForReport(report)
  }

  const handleDeleteReport = (report) => {
    setDeleteConfirmReport(report)
  }

  const confirmDelete = () => {
    if (!deleteConfirmReport) return
    persistReports(savedReports.filter((r) => r.id !== deleteConfirmReport.id))
    setDeleteConfirmReport(null)
    if (editingReportId === deleteConfirmReport.id) resetForm()
    toast.success("Report deleted")
  }

  const handleRunReport = async (report) => {
    const baseName = (report.name || "report").replace(/[^a-zA-Z0-9-_]/g, "-")
    const dateStr = new Date().toISOString().slice(0, 10)
    if (report.content === "logs") {
      setExportingReportId(report.id)
      await new Promise((r) => setTimeout(r, 80))
      try {
        const data = generateMockData()
        const format = report.logsFormat || "pdf"
        const ext = format === "pdf" ? "pdf" : format === "excel" ? "xlsx" : "csv"
        const filename = `${baseName}-${dateStr}.${ext}`
        if (format === "pdf") exportLogsToPDF(data, filename)
        else if (format === "excel") exportLogsToExcel(data, filename)
        else exportLogsToCSV(data, filename)
        toast.success("Report exported")
      } finally {
        setExportingReportId(null)
      }
      return
    }
    if (report.content === "dashboard" || report.content === "both") {
      const runState = {
        runReport: report.content,
        reportName: baseName,
        reportId: report.id,
        runLogsToo: report.content === "both",
      }
      try {
        sessionStorage.setItem("modee-pay-run-report", JSON.stringify(runState))
      } catch (_) {}
      navigate("/", { state: runState })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <FileBarChart className="h-7 w-7 text-success" />
          Reporting
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Create custom reports with optional scheduling. Choose logs only, dashboard only, or both (PDF with dashboard first).
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-l-4 border-l-success">
          <CardHeader className="pb-2 pt-4 px-4 sm:px-6">
            <CardTitle className="text-lg">Create report</CardTitle>
            <CardDescription className="text-xs">
              Configure content and schedule. For &quot;Both&quot;, report is PDF with dashboard first.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-0 px-4 sm:px-6 pb-4">
            <div className="space-y-1.5">
              <Label htmlFor="report-name" className="text-sm">Report name</Label>
              <Input
                id="report-name"
                placeholder="My custom report"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                className="max-w-sm h-9"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Schedule</Label>
              <RadioGroup value={schedule} onValueChange={setSchedule} className="flex gap-4">
                {SCHEDULE_OPTIONS.map((opt) => (
                  <div key={opt.value} className="flex items-center space-x-2">
                    <RadioGroupItem value={opt.value} id={`schedule-${opt.value}`} />
                    <Label htmlFor={`schedule-${opt.value}`} className="font-normal cursor-pointer flex items-center gap-1.5 text-sm">
                      <Calendar className="h-4 w-4" />
                      {opt.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {schedule === "scheduled" && (
                <div className="pl-6 space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-muted-foreground text-xs">Frequency</Label>
                    <Select value={scheduleFrequency} onValueChange={setScheduleFrequency}>
                      <SelectTrigger className="h-9 w-[140px]">
                        {FREQUENCY_OPTIONS.find((o) => o.value === scheduleFrequency)?.label ?? "Daily"}
                      </SelectTrigger>
                      <SelectContent>
                        {FREQUENCY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="schedule-time" className="text-muted-foreground text-xs">
                      Time
                    </Label>
                    <Input
                      id="schedule-time"
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="h-9 w-[140px]"
                    />
                  </div>
                  {scheduleFrequency === "weekly" && (
                    <div className="space-y-1.5">
                      <Label className="text-muted-foreground text-xs">Day of week</Label>
                      <Select value={scheduleDayOfWeek} onValueChange={setScheduleDayOfWeek}>
                        <SelectTrigger className="h-9 w-[160px]">
                          {DAYS_OF_WEEK.find((d) => d.value === scheduleDayOfWeek)?.label ?? "Monday"}
                        </SelectTrigger>
                        <SelectContent>
                          {DAYS_OF_WEEK.map((d) => (
                            <SelectItem key={d.value} value={d.value}>
                              {d.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {scheduleFrequency === "monthly" && (
                    <div className="space-y-1.5">
                      <Label className="text-muted-foreground text-xs">Day of month</Label>
                      <Select value={String(scheduleDayOfMonth)} onValueChange={(v) => setScheduleDayOfMonth(v)}>
                        <SelectTrigger className="h-9 w-[100px]">
                          {scheduleDayOfMonth}
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              {n}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Content</Label>
              <RadioGroup value={content} onValueChange={setContent} className="space-y-2">
                {CONTENT_OPTIONS.map((opt) => (
                  <div
                    key={opt.value}
                    className={cn(
                      "flex items-start space-x-3 rounded-lg border p-3 cursor-pointer transition-colors hover:bg-muted/50",
                      content === opt.value && "border-success/50 bg-success/5"
                    )}
                    onClick={() => setContent(opt.value)}
                  >
                    <RadioGroupItem value={opt.value} id={`content-${opt.value}`} />
                    <div className="flex-1 min-w-0">
                      <Label htmlFor={`content-${opt.value}`} className="font-medium cursor-pointer flex items-center gap-2 text-sm">
                        {opt.value === "logs" && <FileText className="h-4 w-4 shrink-0" />}
                        {opt.value === "dashboard" && <LayoutDashboard className="h-4 w-4 shrink-0" />}
                        {opt.value === "both" && (
                          <>
                            <LayoutDashboard className="h-4 w-4 shrink-0" />
                            <FileText className="h-4 w-4 shrink-0" />
                          </>
                        )}
                        {opt.label}
                      </Label>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{opt.description}</p>
                      {opt.value === "both" && (
                        <p className="text-xs text-success font-medium mt-0.5">Always PDF · Dashboard first page</p>
                      )}
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {content === "logs" && (
              <div className="space-y-1.5">
                <Label className="text-sm">Logs format</Label>
                <Select value={logsFormat} onValueChange={setLogsFormat}>
                  <SelectTrigger className="h-9 w-[120px]">
                    {LOGS_FORMAT_OPTIONS.find((o) => o.value === logsFormat)?.label ?? "PDF"}
                  </SelectTrigger>
                  <SelectContent>
                    {LOGS_FORMAT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={handleCreateOrUpdateReport} className="gap-2 h-9">
                {editingReportId ? "Save changes" : "Create report"}
              </Button>
              {editingReportId && (
                <Button variant="outline" size="sm" className="h-9" onClick={resetForm}>
                  Cancel
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 pt-4 px-4 sm:px-6">
            <CardTitle className="text-lg">Saved reports</CardTitle>
            <CardDescription className="text-xs">
              {savedReports.length === 0
                ? "No reports yet. Create one using the form."
                : "Your custom and scheduled reports."}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 px-4 sm:px-6 pb-4">
            {savedReports.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No reports created yet.</p>
            ) : (
              <ul className="space-y-2">
                {savedReports.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {r.content === "both"
                          ? "Logs + Dashboard (PDF)"
                          : r.content === "logs"
                            ? `Logs only (${(r.logsFormat || "pdf").toUpperCase()})`
                            : "Dashboard only"}
                        {r.schedule === "scheduled" && r.scheduleConfig && ` · ${formatScheduleDescription(r.scheduleConfig)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleRunReport(r)}
                        disabled={exportingReportId !== null}
                        title="Run"
                      >
                        {exportingReportId === r.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => handleEditReport(r)} title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => handleDeleteReport(r)} title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!deleteConfirmReport} onOpenChange={(open) => !open && setDeleteConfirmReport(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete report</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteConfirmReport?.name}&quot;? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteConfirmReport(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ReportingPage
