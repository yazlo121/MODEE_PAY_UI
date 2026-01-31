import React from "react"
import { ChevronDown, Search, Calendar, Save, Trash2 } from "lucide-react"
import { Label } from "./ui/label"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { SearchableSelect } from "./ui/searchable-select"
import { Select, SelectTrigger, SelectContent, SelectItem } from "./ui/select"
import { cn } from "../lib/utils"

const DATE_PRESETS = [
  { key: "12H", label: "12H" },
  { key: "24H", label: "24H" },
  { key: "7D", label: "7D" },
  { key: "1M", label: "1M" },
]

function getPresetRange(presetKey) {
  const now = new Date()
  let start
  switch (presetKey) {
    case "12H":
      start = new Date(now.getTime() - 12 * 60 * 60 * 1000)
      return {
        timestamp_dateFrom: start.toISOString().slice(0, 10),
        timestamp_dateTo: now.toISOString().slice(0, 10),
        timestamp_timeFrom: start.toTimeString().slice(0, 5),
        timestamp_timeTo: now.toTimeString().slice(0, 5),
      }
    case "24H":
      start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      return {
        timestamp_dateFrom: start.toISOString().slice(0, 10),
        timestamp_dateTo: now.toISOString().slice(0, 10),
        timestamp_timeFrom: start.toTimeString().slice(0, 5),
        timestamp_timeTo: now.toTimeString().slice(0, 5),
      }
    case "7D":
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      return {
        timestamp_dateFrom: start.toISOString().slice(0, 10),
        timestamp_dateTo: now.toISOString().slice(0, 10),
        timestamp_timeFrom: "",
        timestamp_timeTo: "",
      }
    case "1M":
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      return {
        timestamp_dateFrom: start.toISOString().slice(0, 10),
        timestamp_dateTo: now.toISOString().slice(0, 10),
        timestamp_timeFrom: "",
        timestamp_timeTo: "",
      }
    default:
      return null
  }
}

export function convertToInternalFormat(ddmmyyyy) {
  if (!ddmmyyyy || typeof ddmmyyyy !== "string") return ""
  const parts = ddmmyyyy.split("/")
  if (parts.length === 3) {
    const [day, month, year] = parts
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`
  }
  return ddmmyyyy
}

const isValidInput = (value) => {
  if (!value) return true
  const regex = /^(\d{0,2})(\/)?(\d{0,2})?(\/)?(\d{0,4})?$/
  return regex.test(value)
}

const formatDateInput = (value) => {
  const digits = value.replace(/\D/g, "")
  if (digits.length === 0) return ""
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`
}

export function isValidCompleteDate(value) {
  if (!value) return { valid: true }
  const regex = /^(\d{2})\/(\d{2})\/(\d{4})$/
  if (!regex.test(value)) {
    return { valid: false, error: "Please enter a valid date (dd/mm/yyyy)" }
  }
  const [, day, month, year] = value.match(regex)
  const d = parseInt(day, 10)
  const m = parseInt(month, 10)
  const y = parseInt(year, 10)
  if (m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, error: "Please enter a valid date (dd/mm/yyyy)" }
  }
  const date = new Date(y, m - 1, d)
  if (date.getDate() !== d || date.getMonth() !== m - 1 || date.getFullYear() !== y) {
    return { valid: false, error: "Please enter a valid date (dd/mm/yyyy)" }
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (date > today) {
    return { valid: false, error: "Date cannot be in the future" }
  }
  return { valid: true }
}

function TableFilters({
  columns,
  pendingFilters = {},
  onFilterChange,
  dateErrors = {},
  onApplyFilters,
  onPresetSelect,
  savedViews = [],
  onApplyView,
  onSaveViewClick,
  onDeleteView,
  scopeOptions = [],
  showAdvanced,
  onToggleAdvanced,
  advancedActiveCount,
  activePreset,
}) {
  const handleSearchChange = (value) => {
    onFilterChange("search", value)
  }

  const handleSeverityChange = (value) => {
    onFilterChange("severity_text", value === "all" ? "" : value)
  }

  const handleScopeChange = (value) => {
    onFilterChange("scope_name_dropdown", value === "all" ? "" : value)
  }

  const handleTimestampChange = (type, value) => {
    onFilterChange(`timestamp_${type}`, value)
  }

  const getDisplayDate = (type) => pendingFilters[`timestamp_${type}`] || ""

  /** Normalize to YYYY-MM-DD for date input (accepts YYYY-MM-DD or DD/MM/YYYY) */
  const getDatePickerValue = (type) => {
    const raw = getDisplayDate(type)
    if (!raw) return ""
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
    const converted = convertToInternalFormat(raw)
    return converted || raw
  }

  const handlePresetClick = (presetKey) => {
    const range = getPresetRange(presetKey)
    if (range && onPresetSelect) onPresetSelect(range, presetKey)
  }

  return (
    <div className="space-y-4">
      {/* Always visible: Search + 2 dropdowns + Time range presets + Advanced Filters button */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by ID, scope, or message..."
            value={pendingFilters.search ?? ""}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9 h-9 rounded-lg border-border bg-card"
          />
        </div>
        <SearchableSelect
          value={pendingFilters.severity_text ?? ""}
          onValueChange={handleSeverityChange}
          options={[
            { value: "", label: "All" },
            { value: "INFO", label: "INFO" },
            { value: "ERROR", label: "ERROR" },
          ]}
          placeholder="Severity: All"
          className="w-[140px]"
          triggerClassName="border-border bg-card"
        />
        <SearchableSelect
          value={pendingFilters.scope_name_dropdown ?? ""}
          onValueChange={handleScopeChange}
          options={[{ value: "", label: "All" }, ...scopeOptions]}
          placeholder="Scope: All"
          className="w-[220px] min-w-0"
          emptyMessage="No scopes match"
          triggerClassName="border-border bg-card"
        />
        <div className="flex items-center gap-1.5 rounded-lg border border-border p-1 bg-card">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground mr-1 hidden sm:inline">Range:</span>
          {DATE_PRESETS.map((preset) => (
            <Button
              key={preset.key}
              variant={activePreset === preset.key ? "default" : "ghost"}
              size="sm"
              className={cn(
                "h-8 rounded-md px-2.5 text-xs font-medium",
                activePreset === preset.key && "bg-success text-white hover:bg-success/90 hover:text-white"
              )}
              onClick={() => handlePresetClick(preset.key)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
        <Button
          variant={showAdvanced ? "secondary" : "outline"}
          size="sm"
          onClick={onToggleAdvanced}
          className="h-9 gap-2 rounded-lg"
        >
          Advanced Filters
          {advancedActiveCount > 0 && (
            <span className="ml-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-success/20 px-1.5 text-xs font-medium text-success">
              {advancedActiveCount}
            </span>
          )}
        </Button>
      </div>

      {/* Advanced filters panel (shown when Advanced Filters is pressed) */}
      {showAdvanced && (
        <div className="rounded-xl border border-success/20 bg-success/5 p-5 space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Saved views</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value=""
                onValueChange={(val) => {
                  const view = savedViews.find((v) => String(v.id) === val)
                  if (view && onApplyView) onApplyView(view)
                }}
              >
                <SelectTrigger className="h-9 w-[200px]">
                  {savedViews.length ? "Choose a view…" : "No saved views"}
                </SelectTrigger>
                <SelectContent>
                  {savedViews.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      <span className="flex items-center justify-between gap-2 w-full">
                        {v.name}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            onDeleteView?.(e, v.id)
                          }}
                          className="ml-auto rounded p-0.5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
                          title="Remove view"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-9 gap-2" onClick={() => onSaveViewClick?.()}>
                <Save className="h-4 w-4" />
                Save current view
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {columns.map((column) => {
              if (column.key === "severity_text" || column.key === "scope_name") {
                if (column.key === "severity_text") return null
                return (
                  <div key={column.key} className="space-y-2">
                    <Label htmlFor={`filter-${column.key}`}>{column.label} (text)</Label>
                    <Input
                      id={`filter-${column.key}`}
                      placeholder={`Filter by ${column.label}...`}
                      value={pendingFilters[column.key] || ""}
                      onChange={(e) => onFilterChange(column.key, e.target.value)}
                      className="rounded-lg"
                    />
                  </div>
                )
              }

              if (column.key === "timestamp") {
                return (
                  <div key={column.key} className="space-y-2 sm:col-span-2 lg:col-span-4">
                    <Label>{column.label}</Label>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Date from</Label>
                        <Input
                          type="date"
                          value={getDatePickerValue("dateFrom")}
                          className={cn("rounded-lg h-9", dateErrors.dateFrom && "border-destructive")}
                          onChange={(e) => handleTimestampChange("dateFrom", e.target.value || "")}
                        />
                        {dateErrors.dateFrom && (
                          <p className="text-xs text-destructive">{dateErrors.dateFrom}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Date to</Label>
                        <Input
                          type="date"
                          value={getDatePickerValue("dateTo")}
                          className={cn("rounded-lg h-9", dateErrors.dateTo && "border-destructive")}
                          onChange={(e) => handleTimestampChange("dateTo", e.target.value || "")}
                        />
                        {dateErrors.dateTo && (
                          <p className="text-xs text-destructive">{dateErrors.dateTo}</p>
                        )}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Time from</Label>
                        <Input
                          type="time"
                          value={pendingFilters.timestamp_timeFrom || ""}
                          onChange={(e) => handleTimestampChange("timeFrom", e.target.value)}
                          className="rounded-lg"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Time to</Label>
                        <Input
                          type="time"
                          value={pendingFilters.timestamp_timeTo || ""}
                          onChange={(e) => handleTimestampChange("timeTo", e.target.value)}
                          className="rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )
              }

              if (column.key === "id") {
                return (
                  <div key={column.key} className="space-y-2">
                    <Label htmlFor={`filter-${column.key}`}>{column.label}</Label>
                    <Input
                      id={`filter-${column.key}`}
                      placeholder={`Filter by ${column.label}...`}
                      value={pendingFilters[column.key] || ""}
                      onChange={(e) => onFilterChange(column.key, e.target.value)}
                      className="rounded-lg"
                    />
                  </div>
                )
              }

              return null
            })}
          </div>
          <Button onClick={onApplyFilters} className="rounded-lg">
            Apply Filters
          </Button>
        </div>
      )}
    </div>
  )
}

export default TableFilters
