import React, { useState, useMemo, forwardRef, useImperativeHandle, useRef, useEffect } from "react"
import { Filter, X, Eye, Download, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import TableFilters, { isValidCompleteDate, convertToInternalFormat } from "./TableFilters"
import VerifyButton from "./VerifyButton"
import { generateMockData } from "../services/mockDataService"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Skeleton } from "./ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table"
import {
  Pagination,
  PaginationContent,
  PaginationLabel,
  PaginationNext,
  PaginationPrevious,
} from "./ui/pagination"
import { Select, SelectTrigger, SelectContent, SelectItem } from "./ui/select"
import { cn } from "../lib/utils"

const COLUMNS = [
  { key: "id", label: "ID" },
  { key: "severity_text", label: "Severity" },
  { key: "scope_name", label: "Scope Name" },
  { key: "timestamp", label: "Timestamp" },
]

const PAGE_SIZE_OPTIONS = [10, 50, 100, 500, 1000]

const DataTable = forwardRef(function DataTable(
  { onRowClick, onExportClick, onSelectionChange, savedViews = [], onApplyView, onSaveViewClick, onDeleteView },
  ref
) {
  const [mockData] = useState(generateMockData())
  const [appliedFilters, setAppliedFilters] = useState({})
  const [pendingFilters, setPendingFilters] = useState({})
  const [dateErrors, setDateErrors] = useState({ dateFrom: null, dateTo: null })
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortKey, setSortKey] = useState(null)
  const [sortDirection, setSortDirection] = useState("asc")
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [activePreset, setActivePreset] = useState(null)
  const [loading, setLoading] = useState(true)
  const tableColumnKeys = COLUMNS.map((col) => col.key)

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(t)
  }, [])

  const scopeOptions = useMemo(() => {
    const set = new Set()
    mockData.forEach((r) => {
      if (r.scope_name && r.scope_name.trim()) set.add(r.scope_name)
    })
    return Array.from(set)
      .sort()
      .map((s) => ({
        value: s,
        label: s.length > 45 ? s.slice(0, 45) + "…" : s,
      }))
  }, [mockData])

  const filteredData = useMemo(() => {
    return mockData.filter((record) => {
      const search = (appliedFilters.search || "").trim().toLowerCase()
      if (search) {
        const idStr = String(record.id ?? "")
        const scopeStr = String(record.scope_name ?? "")
        const bodyStr = String(record.body ?? "")
        if (
          !idStr.toLowerCase().includes(search) &&
          !scopeStr.toLowerCase().includes(search) &&
          !bodyStr.toLowerCase().includes(search)
        ) {
          return false
        }
      }

      const severityVal = appliedFilters.severity_text
      if (severityVal && severityVal.trim()) {
        if (record.severity_text !== severityVal) return false
      }

      const scopeDropdown = appliedFilters.scope_name_dropdown
      if (scopeDropdown && scopeDropdown.trim()) {
        if ((record.scope_name || "") !== scopeDropdown) return false
      }

      if (appliedFilters.timestamp_dateFrom || appliedFilters.timestamp_dateTo || appliedFilters.timestamp_timeFrom || appliedFilters.timestamp_timeTo) {
        const dateFrom = appliedFilters.timestamp_dateFrom
        const dateTo = appliedFilters.timestamp_dateTo
        const timeFrom = appliedFilters.timestamp_timeFrom
        const timeTo = appliedFilters.timestamp_timeTo
        const recordDate = new Date(record.timestamp)
        const recordDateStr = recordDate.toISOString().split("T")[0]
        const recordTimeStr = recordDate.toTimeString().split(" ")[0].substring(0, 5)
        if (dateFrom && recordDateStr < dateFrom) return false
        if (dateTo && recordDateStr > dateTo) return false
        const dateMatches =
          (!dateFrom || recordDateStr >= dateFrom) && (!dateTo || recordDateStr <= dateTo)
        if (dateMatches && (timeFrom || timeTo)) {
          if (timeFrom && recordTimeStr < timeFrom) return false
          if (timeTo && recordTimeStr > timeTo) return false
        }
      }

      const idFilter = (appliedFilters.id || "").trim()
      if (idFilter && !String(record.id ?? "").toLowerCase().includes(idFilter.toLowerCase())) return false

      const scopeTextFilter = (appliedFilters.scope_name || "").trim()
      if (scopeTextFilter && !String(record.scope_name ?? "").toLowerCase().includes(scopeTextFilter.toLowerCase())) return false

      return true
    })
  }, [mockData, appliedFilters])

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData
    const dir = sortDirection === "asc" ? 1 : -1
    return [...filteredData].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (sortKey === "timestamp") {
        const ad = new Date(av).getTime()
        const bd = new Date(bv).getTime()
        return (ad - bd) * dir
      }
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir
      const as = String(av ?? "")
      const bs = String(bv ?? "")
      return as.localeCompare(bs, undefined, { numeric: true }) * dir
    })
  }, [filteredData, sortKey, sortDirection])

  const selectedRows = useMemo(
    () => sortedData.filter((r) => selectedIds.has(r.id)),
    [sortedData, selectedIds]
  )

  useImperativeHandle(ref, () => ({
    getFilteredData: () => sortedData,
    getFilteredCount: () => sortedData.length,
    getFilters: () => ({ ...appliedFilters }),
    applyFilters: (filters) => {
      if (filters && typeof filters === "object") {
        setAppliedFilters({ ...filters })
        setPendingFilters({})
        setDateErrors({ dateFrom: null, dateTo: null })
        setPage(1)
      }
    },
    getSelectedIds: () => Array.from(selectedIds),
    getSelectedRows: () => selectedRows,
    clearSelection: () => setSelectedIds(new Set()),
  }), [sortedData, appliedFilters, selectedIds, selectedRows])

  useEffect(() => {
    onSelectionChange?.(Array.from(selectedIds))
  }, [selectedIds, onSelectionChange])

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize))
  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize
    return sortedData.slice(start, start + pageSize)
  }, [sortedData, page, pageSize])

  const handleHeaderClick = (colKey) => {
    if (sortKey === colKey) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(colKey)
      setSortDirection("asc")
    }
    setPage(1)
  }

  const handlePageSizeChange = (value) => {
    const n = parseInt(value, 10)
    if (!isNaN(n)) setPageSize(n)
    setPage(1)
  }

  const pageIds = useMemo(() => paginatedData.map((r) => r.id), [paginatedData])
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id))
  const somePageSelected = pageIds.some((id) => selectedIds.has(id))
  const selectAllCheckboxRef = useRef(null)
  useEffect(() => {
    const el = selectAllCheckboxRef.current
    if (el) el.indeterminate = somePageSelected && !allPageSelected
  }, [somePageSelected, allPageSelected])

  const handleSelectAll = (e) => {
    e.stopPropagation()
    if (allPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        pageIds.forEach((id) => next.delete(id))
        return next
      })
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        pageIds.forEach((id) => next.add(id))
        return next
      })
    }
  }

  const handleToggleRow = (e, recordId) => {
    e.stopPropagation()
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(recordId)) next.delete(recordId)
      else next.add(recordId)
      return next
    })
  }

  const handleFilterChange = (columnKey, value) => {
    const quickKeys = ["search", "severity_text", "scope_name_dropdown"]
    if (quickKeys.includes(columnKey)) {
      setAppliedFilters((prev) => ({ ...prev, [columnKey]: value }))
      setPage(1)
      return
    }
    setPendingFilters((prev) => ({ ...prev, [columnKey]: value }))
    if (columnKey === "timestamp_dateFrom") setDateErrors((prev) => ({ ...prev, dateFrom: null }))
    if (columnKey === "timestamp_dateTo") setDateErrors((prev) => ({ ...prev, dateTo: null }))
  }

  const handleApplyFilters = () => {
    const errors = { dateFrom: null, dateTo: null }
    let hasErrors = false
    const fromRaw = pendingFilters?.timestamp_dateFrom
    const toRaw = pendingFilters?.timestamp_dateTo
    const isIsoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s)
    if (fromRaw && !isIsoDate(fromRaw)) {
      const v = isValidCompleteDate(fromRaw)
      if (!v.valid) {
        errors.dateFrom = v.error
        hasErrors = true
      }
    }
    if (toRaw && !isIsoDate(toRaw)) {
      const v = isValidCompleteDate(toRaw)
      if (!v.valid) {
        errors.dateTo = v.error
        hasErrors = true
      }
    }
    if (hasErrors) {
      setDateErrors(errors)
      return
    }
    const advanced = { ...pendingFilters }
    if (advanced.timestamp_dateFrom && !isIsoDate(advanced.timestamp_dateFrom))
      advanced.timestamp_dateFrom = convertToInternalFormat(advanced.timestamp_dateFrom)
    if (advanced.timestamp_dateTo && !isIsoDate(advanced.timestamp_dateTo))
      advanced.timestamp_dateTo = convertToInternalFormat(advanced.timestamp_dateTo)
    setAppliedFilters((prev) => ({ ...prev, ...advanced }))
    setDateErrors({ dateFrom: null, dateTo: null })
    setActivePreset(null)
    setPage(1)
  }

  const handlePresetSelect = (range) => {
    if (!range || typeof range !== "object") return
    setAppliedFilters((prev) => ({ ...prev, ...range }))
    setPendingFilters((prev) => ({ ...prev, ...range }))
    setDateErrors({ dateFrom: null, dateTo: null })
    setPage(1)
  }

  const clearFilters = () => {
    setAppliedFilters({})
    setPendingFilters({})
    setDateErrors({ dateFrom: null, dateTo: null })
    setActivePreset(null)
    setPage(1)
  }

  const advancedFilterKeys = [
    "timestamp_dateFrom",
    "timestamp_dateTo",
    "timestamp_timeFrom",
    "timestamp_timeTo",
    "id",
    "scope_name",
  ]
  const advancedActiveCount = advancedFilterKeys.filter(
    (k) => appliedFilters[k] != null && String(appliedFilters[k]).trim() !== ""
  ).length
  const hasActiveFilters =
    (appliedFilters.search && appliedFilters.search.trim()) ||
    (appliedFilters.severity_text && appliedFilters.severity_text.trim()) ||
    (appliedFilters.scope_name_dropdown && appliedFilters.scope_name_dropdown.trim()) ||
    advancedActiveCount > 0

  const formatTimestamp = (val) =>
    val
      ? new Date(val).toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : "—"

  const formatScope = (val) => {
    if (!val) return "N/A"
    return val.length > 40 ? val.substring(0, 40) + "…" : val
  }

  return (
    <div className="space-y-4">
      <Card className="border-l-4 border-l-success">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-xl font-bold text-foreground flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/15 text-success">
              <Filter className="h-4 w-4" />
            </span>
            MODEE Pay Logs
          </CardTitle>
          <div className="flex items-center gap-2">
            {onExportClick && (
              <Button variant="outline" size="sm" onClick={onExportClick} className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            )}
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters} className="gap-2">
                <X className="h-4 w-4" />
                Clear filters
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <TableFilters
            columns={COLUMNS}
            pendingFilters={{ ...appliedFilters, ...pendingFilters }}
            onFilterChange={handleFilterChange}
            dateErrors={dateErrors}
            onApplyFilters={handleApplyFilters}
            onPresetSelect={handlePresetSelect}
            activePreset={activePreset}
            savedViews={savedViews}
            onApplyView={onApplyView}
            onSaveViewClick={onSaveViewClick}
            onDeleteView={onDeleteView}
            scopeOptions={scopeOptions}
            showAdvanced={showAdvancedFilters}
            onToggleAdvanced={() => {
              if (!showAdvancedFilters) {
                setPendingFilters((prev) => ({
                  ...prev,
                  timestamp_dateFrom: appliedFilters.timestamp_dateFrom ?? prev.timestamp_dateFrom,
                  timestamp_dateTo: appliedFilters.timestamp_dateTo ?? prev.timestamp_dateTo,
                  timestamp_timeFrom: appliedFilters.timestamp_timeFrom ?? prev.timestamp_timeFrom,
                  timestamp_timeTo: appliedFilters.timestamp_timeTo ?? prev.timestamp_timeTo,
                  id: appliedFilters.id ?? prev.id,
                  scope_name: appliedFilters.scope_name ?? prev.scope_name,
                }))
              }
              setShowAdvancedFilters((v) => !v)
            }}
            advancedActiveCount={advancedActiveCount}
          />

          <div className="rounded-xl border border-border overflow-hidden flex flex-col">
            <div className="overflow-auto max-h-[60vh] min-h-[200px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-success/10 hover:bg-success/10 border-b-2 border-success/20 sticky top-0 z-10 shadow-sm [&_th]:bg-success/10 [&_th]:backdrop-blur-sm">
                  <TableHead className="w-12 font-semibold text-foreground py-4" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      ref={selectAllCheckboxRef}
                      checked={allPageSelected}
                      onChange={handleSelectAll}
                      className="h-4 w-4 rounded border-border accent-success cursor-pointer"
                      aria-label="Select all on page"
                    />
                  </TableHead>
                  {COLUMNS.map((col) => (
                    <TableHead
                      key={col.key}
                      className="font-semibold text-foreground py-4 cursor-pointer select-none hover:bg-success/20 transition-colors"
                      onClick={() => handleHeaderClick(col.key)}
                    >
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {sortKey === col.key ? (
                          sortDirection === "asc" ? (
                            <ArrowUp className="h-4 w-4" />
                          ) : (
                            <ArrowDown className="h-4 w-4" />
                          )
                        ) : (
                          <ArrowUpDown className="h-4 w-4 opacity-50" />
                        )}
                      </span>
                    </TableHead>
                  ))}
                  <TableHead className="w-[120px] font-semibold text-foreground py-4">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, rowIdx) => (
                    <TableRow key={`skeleton-${rowIdx}`}>
                      <TableCell className="w-12">
                        <Skeleton className="h-4 w-4 rounded" />
                      </TableCell>
                      {COLUMNS.map((col) => (
                        <TableCell key={col.key}>
                          <Skeleton className="h-5 w-full max-w-[80px]" />
                        </TableCell>
                      ))}
                      <TableCell className="w-[200px]">
                        <Skeleton className="h-8 w-20" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={COLUMNS.length + 2}
                      className="h-32 text-center text-muted-foreground"
                    >
                      <p className="font-medium">No logs match your filters</p>
                      <p className="text-sm mt-1">
                        {appliedFilters.timestamp_dateFrom || appliedFilters.timestamp_dateTo
                          ? "No logs in this period. Try a different date range or clear filters."
                          : "Try adjusting your filters or clear them to see all records."}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((record, idx) => (
                    <TableRow
                      key={record.id}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-success/5",
                        idx % 2 === 1 && "bg-muted/30",
                        selectedIds.has(record.id) && "bg-success/10"
                      )}
                      onClick={() => onRowClick({ ...record, _tableColumns: tableColumnKeys })}
                    >
                      <TableCell className="w-12" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(record.id)}
                          onChange={(e) => handleToggleRow(e, record.id)}
                          className="h-4 w-4 rounded border-border accent-success cursor-pointer"
                          aria-label={`Select record ${record.id}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{record.id}</TableCell>
                      <TableCell>
                        <Badge
                          variant={record.severity_text === "ERROR" ? "destructive" : "success"}
                        >
                          {record.severity_text}
                        </Badge>
                      </TableCell>
                      <TableCell title={record.scope_name || undefined}>
                        {formatScope(record.scope_name)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatTimestamp(record.timestamp)}
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} className="w-[200px]">
                        <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => onRowClick({ ...record, _tableColumns: tableColumnKeys })}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <VerifyButton recordId={record.id} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, sortedData.length)}{" "}
                of {sortedData.length} records
              </p>
              <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                <SelectTrigger className="w-[140px] min-w-[140px] h-8 text-sm">
                  {pageSize} per page
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Pagination>
              <PaginationContent>
                <PaginationPrevious
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                />
                <PaginationLabel>
                  Page {page} of {totalPages}
                </PaginationLabel>
                <PaginationNext
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                />
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>
    </div>
  )
})

export default DataTable
