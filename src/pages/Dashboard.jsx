import React, { useState, useMemo, useRef, useEffect } from "react"
import { useLocation, useNavigate, Link } from "react-router-dom"
import { useToast } from "../contexts/ToastContext"
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { BarChart3, Activity, PieChart as PieChartIcon, AlertCircle, TrendingUp, Search, X, Download, CreditCard, CheckCircle, Clock, XCircle, RotateCcw, Loader2 } from "lucide-react"
import { generateMockData } from "../services/mockDataService"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Skeleton } from "../components/ui/skeleton"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { SearchableSelect } from "../components/ui/searchable-select"
import { exportDashboardToPDFWithCharts, exportLogsToPDF } from "../services/exportService"

/** Apply dashboard filters (search, severity, scope, date range) to records. Same logic as DataTable. */
function applyDashboardFilters(records, filters) {
  if (!records.length) return records
  return records.filter((record) => {
    const search = (filters.search || "").trim().toLowerCase()
    if (search) {
      const idStr = String(record.id ?? "")
      const scopeStr = String(record.scope_name ?? "")
      const bodyStr = String(record.body ?? "")
      if (
        !idStr.toLowerCase().includes(search) &&
        !scopeStr.toLowerCase().includes(search) &&
        !bodyStr.toLowerCase().includes(search)
      )
        return false
    }
    const severityVal = (filters.severity_text || "").trim()
    if (severityVal && record.severity_text !== severityVal) return false
    const scopeVal = (filters.scope_name_dropdown || "").trim()
    if (scopeVal && (record.scope_name || "") !== scopeVal) return false
    const dateFrom = (filters.timestamp_dateFrom || "").trim()
    const dateTo = (filters.timestamp_dateTo || "").trim()
    if (dateFrom || dateTo) {
      const recordDate = new Date(record.timestamp)
      const recordDateStr = recordDate.toISOString().split("T")[0]
      if (dateFrom && recordDateStr < dateFrom) return false
      if (dateTo && recordDateStr > dateTo) return false
    }
    return true
  })
}

const calculateKPIData = (userFilteredRecords, timeRange) => {
  if (!userFilteredRecords.length) {
    return {
      totalRecords: 0,
      recordsInRange: 0,
      infoCount: 0,
      errorCount: 0,
      errorRate: "0",
      avgPerHour: "0",
      chartData: [],
      severityPieData: [
        { name: "INFO", value: 0, color: "hsl(120 47% 36%)" },
        { name: "ERROR", value: 0, color: "hsl(0 68% 50%)" },
      ],
      paymentTotal: 0,
      paymentSuccess: 0,
      paymentPending: 0,
      paymentFailed: 0,
      paymentReversed: 0,
      paymentSuccessRate: "0",
    }
  }
  const recordDates = userFilteredRecords.map((r) => new Date(r.timestamp)).sort((a, b) => b - a)
  const mostRecentDate = recordDates[0] || new Date()
  const now = mostRecentDate

  let startDate
  if (timeRange === "day") {
    startDate = new Date(mostRecentDate)
    startDate.setHours(0, 0, 0, 0)
  } else if (timeRange === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  } else {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }

  let timeFilteredRecords = userFilteredRecords.filter((record) => {
    const recordDate = new Date(record.timestamp)
    if (timeRange === "day") {
      const recordDay = new Date(recordDate)
      recordDay.setHours(0, 0, 0, 0)
      const mostRecentDay = new Date(mostRecentDate)
      mostRecentDay.setHours(0, 0, 0, 0)
      return recordDay.getTime() === mostRecentDay.getTime()
    }
    return recordDate >= startDate && recordDate <= now
  })

  if (timeFilteredRecords.length === 0) timeFilteredRecords = userFilteredRecords
  const recordsToUse = timeFilteredRecords

  const totalRecords = userFilteredRecords.length
  const recordsInRange = recordsToUse.length
  const infoCount = recordsToUse.filter((r) => r.severity_text === "INFO").length
  const errorCount = recordsToUse.filter((r) => r.severity_text === "ERROR").length

  const generateChartData = () => {
    const data = []
    const interval = timeRange === "day" ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000
    const intervals = timeRange === "day" ? 24 : timeRange === "week" ? 7 : 30

    for (let i = intervals; i >= 0; i--) {
      const intervalStart = new Date(now.getTime() - i * interval)
      const intervalEnd = new Date(intervalStart.getTime() + interval)
      const recordsInInterval = recordsToUse.filter((r) => {
        const recordDate = new Date(r.timestamp)
        return recordDate >= intervalStart && recordDate < intervalEnd
      })
      const errorInInterval = recordsInInterval.filter((r) => r.severity_text === "ERROR").length
      data.push({
        date:
          timeRange === "day"
            ? intervalStart.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
            : intervalStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        total: recordsInInterval.length,
        error: errorInInterval,
      })
    }
    return data
  }

  const chartData = generateChartData()
  const hoursInRange = timeRange === "day" ? 24 : timeRange === "week" ? 7 * 24 : 30 * 24
  const avgPerHour = (recordsInRange / hoursInRange).toFixed(1)

  const paymentSuccess = recordsToUse.filter((r) => r.payment_status === "success").length
  const paymentPending = recordsToUse.filter((r) => r.payment_status === "pending").length
  const paymentFailed = recordsToUse.filter((r) => r.payment_status === "failed").length
  const paymentReversed = recordsToUse.filter((r) => r.payment_status === "reversed").length
  const paymentTotal = recordsToUse.length
  const paymentSuccessRate =
    paymentTotal > 0 ? ((paymentSuccess / paymentTotal) * 100).toFixed(1) : "0"

  return {
    totalRecords,
    recordsInRange,
    infoCount,
    errorCount,
    errorRate: recordsInRange > 0 ? ((errorCount / recordsInRange) * 100).toFixed(1) : 0,
    avgPerHour,
    chartData,
    severityPieData: [
      { name: "INFO", value: infoCount, color: "hsl(120 47% 36%)" },
      { name: "ERROR", value: errorCount, color: "hsl(0 68% 50%)" },
    ],
    paymentTotal,
    paymentSuccess,
    paymentPending,
    paymentFailed,
    paymentReversed,
    paymentSuccessRate,
  }
}

const CHART_COLORS = {
  primary: "hsl(0 68% 50%)",
  info: "hsl(120 47% 36%)",
  success: "hsl(120 47% 36%)",
  destructive: "hsl(0 72% 51%)",
  muted: "hsl(0 0% 47%)",
}

function Dashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const [timeRange, setTimeRange] = useState("day")
  const [filters, setFilters] = useState({
    search: "",
    severity_text: "",
    scope_name_dropdown: "",
    timestamp_dateFrom: "",
    timestamp_dateTo: "",
  })
  const [loading, setLoading] = useState(true)
  const allRecords = useMemo(() => generateMockData(), [])

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450)
    return () => clearTimeout(t)
  }, [])

  const scopeOptions = useMemo(() => {
    const set = new Set()
    allRecords.forEach((r) => {
      if (r.scope_name && r.scope_name.trim()) set.add(r.scope_name)
    })
    return Array.from(set)
      .sort()
      .map((s) => ({
        value: s,
        label: s.length > 45 ? s.slice(0, 45) + "…" : s,
      }))
  }, [allRecords])

  const filteredRecords = useMemo(
    () => applyDashboardFilters(allRecords, filters),
    [allRecords, filters]
  )
  const kpiData = useMemo(
    () => calculateKPIData(filteredRecords, timeRange),
    [filteredRecords, timeRange]
  )

  const hasActiveFilters =
    (filters.search && filters.search.trim()) ||
    (filters.severity_text && filters.severity_text.trim()) ||
    (filters.scope_name_dropdown && filters.scope_name_dropdown.trim()) ||
    (filters.timestamp_dateFrom && filters.timestamp_dateFrom.trim()) ||
    (filters.timestamp_dateTo && filters.timestamp_dateTo.trim())

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }
  const clearFilters = () => {
    setFilters({
      search: "",
      severity_text: "",
      scope_name_dropdown: "",
      timestamp_dateFrom: "",
      timestamp_dateTo: "",
    })
  }

  const getTimeRangeLabel = () => {
    if (timeRange === "day") return "Last 24 Hours"
    if (timeRange === "week") return "Last 7 Days"
    return "Last 30 Days"
  }

  const timeRanges = [
    { key: "day", label: "24h", color: "success" },
    { key: "week", label: "7d", color: "success" },
    { key: "month", label: "30d", color: "warning" },
  ]
  const [exportingPdf, setExportingPdf] = useState(false)
  const dashboardContentRef = useRef(null)
  const runReportScheduled = useRef(false)
  const runReportDone = useRef(false)

  const handleExportPDF = async (filename) => {
    if (!dashboardContentRef.current) return
    const name = filename || `dashboard-export-${new Date().toISOString().slice(0, 10)}.pdf`
    await exportDashboardToPDFWithCharts(dashboardContentRef.current, name)
  }

  const onExportPdfClick = async () => {
    setExportingPdf(true)
    try {
      await handleExportPDF()
      toast.success("Dashboard exported")
    } catch (e) {
      toast.error("Export failed")
    } finally {
      setExportingPdf(false)
    }
  }

  // When navigated from Reporting "Run" (dashboard or both): wait for DOM, export, then go back
  useEffect(() => {
    let state = location.state
    if (!state?.runReport) {
      try {
        const raw = sessionStorage.getItem("modee-pay-run-report")
        if (raw) state = JSON.parse(raw)
      } catch (_) {}
    }
    const runReport = state?.runReport
    if (!runReport || runReportScheduled.current) return
    runReportScheduled.current = true
    const reportName = state.reportName || "report"
    const dateStr = new Date().toISOString().slice(0, 10)
    const runLogsToo = state.runLogsToo === true

    const timer = setTimeout(async () => {
      if (runReportDone.current) return
      runReportDone.current = true
      try {
        sessionStorage.removeItem("modee-pay-run-report")
      } catch (_) {}

      // Wait for dashboard content ref to be mounted (charts need to render)
      for (let i = 0; i < 40; i++) {
        if (dashboardContentRef.current) break
        await new Promise((r) => setTimeout(r, 100))
      }

      if (dashboardContentRef.current) {
        await handleExportPDF(`${reportName}-dashboard-${dateStr}.pdf`)
      }
      if (runLogsToo) {
        const data = generateMockData()
        exportLogsToPDF(data, `${reportName}-logs-${dateStr}.pdf`)
      }
      toast.success("Report exported")
      navigate("/reporting", { replace: true, state: {} })
    }, 800)

    return () => {
      clearTimeout(timer)
      runReportScheduled.current = false
    }
  }, [location.state, navigate])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">Overview of log entries and severity</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={onExportPdfClick}
              disabled={exportingPdf}
            >
              {exportingPdf ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Export PDF
                </>
              )}
            </Button>
            <div className="flex rounded-xl border border-border p-1.5 bg-card shadow-sm gap-1">
            {timeRanges.map(({ key, label }) => (
              <Button
                key={key}
                variant="ghost"
                size="sm"
                className={timeRange === key ? "capitalize rounded-lg bg-success text-white hover:bg-success/90 hover:text-white" : "capitalize rounded-lg"}
                onClick={() => setTimeRange(key)}
              >
                {label}
              </Button>
            ))}
            </div>
          </div>
        </div>

        {/* Dashboard filters: KPIs and charts are based on filtered data */}
        <Card className="border border-border">
          <CardContent className="py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Search by ID, scope, or message..."
                  value={filters.search}
                  onChange={(e) => setFilter("search", e.target.value)}
                  className="pl-9 h-9 rounded-lg"
                />
              </div>
              <SearchableSelect
                value={filters.severity_text ?? ""}
                onValueChange={(v) => setFilter("severity_text", v ?? "")}
                options={[
                  { value: "", label: "All" },
                  { value: "INFO", label: "INFO" },
                  { value: "ERROR", label: "ERROR" },
                ]}
                placeholder="Severity"
                className="w-[140px]"
              />
              <SearchableSelect
                value={filters.scope_name_dropdown ?? ""}
                onValueChange={(v) => setFilter("scope_name_dropdown", v ?? "")}
                options={[{ value: "", label: "All scopes" }, ...scopeOptions]}
                placeholder="Scope"
                className="w-[220px] min-w-0"
                emptyMessage="No scopes match"
              />
              <div className="flex items-center gap-2">
                <Label htmlFor="dashboard-date-from" className="text-muted-foreground text-sm whitespace-nowrap">
                  From:
                </Label>
                <Input
                  id="dashboard-date-from"
                  type="date"
                  value={filters.timestamp_dateFrom}
                  onChange={(e) => setFilter("timestamp_dateFrom", e.target.value)}
                  className="h-9 rounded-lg w-[140px]"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="dashboard-date-to" className="text-muted-foreground text-sm whitespace-nowrap">
                  To:
                </Label>
                <Input
                  id="dashboard-date-to"
                  type="date"
                  value={filters.timestamp_dateTo}
                  onChange={(e) => setFilter("timestamp_dateTo", e.target.value)}
                  className="h-9 rounded-lg w-[140px]"
                />
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" className="gap-1.5 h-9 text-muted-foreground" onClick={clearFilters}>
                  <X className="h-4 w-4" />
                  Clear filters
                </Button>
              )}
            </div>
            {hasActiveFilters && (
              <p className="text-xs text-muted-foreground mt-2">
                Showing metrics for {filteredRecords.length.toLocaleString()} log
                {filteredRecords.length !== 1 ? "s" : ""} matching filters
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Status Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="border-l-4 border-l-success">
              <CardContent className="pt-4 pb-4">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
        <Card className="border-l-4 border-l-success">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CreditCard className="h-4 w-4" />
              <span className="text-xs font-medium">Total volume</span>
            </div>
            <p className="text-xl font-bold mt-1">{kpiData.paymentTotal?.toLocaleString() ?? "0"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-success">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Success rate</span>
            </div>
            <p className="text-xl font-bold mt-1 text-success">{kpiData.paymentSuccessRate ?? "0"}%</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-info">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-xs font-medium">Pending</span>
            </div>
            <p className="text-xl font-bold mt-1">{kpiData.paymentPending?.toLocaleString() ?? "0"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-destructive">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <XCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Failed</span>
            </div>
            <p className="text-xl font-bold mt-1 text-destructive">{kpiData.paymentFailed?.toLocaleString() ?? "0"}</p>
            <Link
              to="/logs"
              state={{ severity_text: "ERROR" }}
              className="text-xs text-success hover:underline mt-1 inline-block"
            >
              View failed payments →
            </Link>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-warning">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <RotateCcw className="h-4 w-4" />
              <span className="text-xs font-medium">Reversed</span>
            </div>
            <p className="text-xl font-bold mt-1">{kpiData.paymentReversed?.toLocaleString() ?? "0"}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-success">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Success count</span>
            </div>
            <p className="text-xl font-bold mt-1 text-success">{kpiData.paymentSuccess?.toLocaleString() ?? "0"}</p>
          </CardContent>
        </Card>
          </>
        )}
      </div>

      {!loading && filteredRecords.length === 0 && (
        <Card className="border border-dashed border-muted-foreground/30 bg-muted/20">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground font-medium">No data matching filters</p>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your filters or date range.</p>
          </CardContent>
        </Card>
      )}

      <div ref={dashboardContentRef} className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <>
            <Card className="md:col-span-2 border-l-4 border-l-success">
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-9 w-24 mb-4" />
                <Skeleton className="h-[180px] w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20 mb-4" />
                <Skeleton className="h-[120px] w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-36" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-6 w-24 mb-4" />
                <Skeleton className="h-[160px] w-full rounded-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-4" />
                <Skeleton className="h-[120px] w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-28" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-12 mb-4" />
                <Skeleton className="h-[120px] w-full" />
              </CardContent>
            </Card>
          </>
        ) : (
          <>
        {/* Total Log Entries - Large */}
        <Card className="md:col-span-2 border-l-4 border-l-success">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <BarChart3 className="h-4 w-4" />
              </span>
              Total Log Entries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-success">{kpiData.totalRecords.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">All time</p>
            <div className="mt-4 h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={kpiData.chartData}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.success} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={CHART_COLORS.success} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke={CHART_COLORS.success}
                    fill="url(#colorTotal)"
                    strokeWidth={2}
                  />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke={CHART_COLORS.muted} />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Logs in Period */}
        <Card className="border-l-4 border-l-success">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <Activity className="h-4 w-4" />
              </span>
              Logs in Period
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{kpiData.recordsInRange}</div>
            <p className="text-xs text-muted-foreground">{getTimeRangeLabel()}</p>
            <div className="mt-4 h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={kpiData.chartData}>
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke={CHART_COLORS.success}
                    strokeWidth={2}
                    dot={false}
                  />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke={CHART_COLORS.muted} />
                  <Tooltip
                    contentStyle={{
                      fontSize: "11px",
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Severity Breakdown */}
        <Card className="border-l-4 border-l-success">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 text-success">
                <PieChartIcon className="h-4 w-4" />
              </span>
              Severity Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {kpiData.infoCount} INFO / {kpiData.errorCount} ERROR
            </div>
            <p className="text-xs text-muted-foreground">
              {kpiData.recordsInRange > 0
                ? `${((kpiData.infoCount / kpiData.recordsInRange) * 100).toFixed(1)}% INFO`
                : "—"}
            </p>
            <div className="mt-4 h-[160px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={kpiData.severityPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {kpiData.severityPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: "11px",
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Error Rate / Errors by day */}
        <Card className="border-l-4 border-l-destructive">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
                <AlertCircle className="h-4 w-4" />
              </span>
              Error Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{kpiData.errorRate}%</div>
            <p className="text-xs text-muted-foreground">{kpiData.errorCount} errors · trend below</p>
            <div className="mt-4 h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kpiData.chartData}>
                  <Bar dataKey="error" fill={CHART_COLORS.destructive} radius={[4, 4, 0, 0]} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke={CHART_COLORS.muted} />
                  <Tooltip
                    contentStyle={{
                      fontSize: "11px",
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Average per Hour */}
        <Card className="border-l-4 border-l-info">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/15 text-info">
                <TrendingUp className="h-4 w-4" />
              </span>
              Avg per Hour
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-info">{kpiData.avgPerHour}</div>
            <p className="text-xs text-muted-foreground">{getTimeRangeLabel()}</p>
            <div className="mt-4 h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={kpiData.chartData}>
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke={CHART_COLORS.success}
                    strokeWidth={2}
                    dot={false}
                  />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke={CHART_COLORS.muted} />
                  <Tooltip
                    contentStyle={{
                      fontSize: "11px",
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  )
}

export default Dashboard
