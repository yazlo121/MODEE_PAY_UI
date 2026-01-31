import React, { useRef, useState, useEffect, useCallback } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import DataTable from "../components/DataTable"
import ExportLogsDialog from "../components/ExportLogsDialog"
import { useToast } from "../contexts/ToastContext"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog"
import { Bookmark, Trash2, ShieldCheck, Download, Tag, X } from "lucide-react"
import {
  applyLogLimit,
  exportLogsToCSV,
  exportLogsToExcel,
  exportLogsToPDF,
} from "../services/exportService"
import { verifyRecord } from "../services/verificationApi"

const SAVED_VIEWS_KEY = "modee-pay-saved-views"

function loadSavedViews() {
  try {
    const raw = localStorage.getItem(SAVED_VIEWS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveSavedViews(views) {
  try {
    localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(views))
  } catch (_) {}
}

function TablePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const dataTableRef = useRef(null)
  const [exportDialogOpen, setExportDialogOpen] = useState(false)
  const [savedViews, setSavedViews] = useState([])
  const [saveViewDialogOpen, setSaveViewDialogOpen] = useState(false)
  const [saveViewName, setSaveViewName] = useState("")
  const [selectedIds, setSelectedIds] = useState([])
  const [tagDialogOpen, setTagDialogOpen] = useState(false)
  const [tagName, setTagName] = useState("")
  const [bulkVerifyLoading, setBulkVerifyLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    setSavedViews(loadSavedViews())
  }, [])

  // Apply initial filters when navigating from Dashboard "View failed payments" or similar
  useEffect(() => {
    const state = location.state
    if (!state || typeof state !== "object") return
    const filters = { ...state }
    delete filters.runReport
    delete filters.reportName
    delete filters.reportId
    delete filters.runLogsToo
    if (Object.keys(filters).length === 0) return
    const timer = setTimeout(() => {
      dataTableRef.current?.applyFilters?.(filters)
    }, 100)
    return () => clearTimeout(timer)
  }, [location.state])

  const persistViews = useCallback((views) => {
    setSavedViews(views)
    saveSavedViews(views)
  }, [])

  const handleApplyView = (view) => {
    if (!view?.filters) return
    dataTableRef.current?.applyFilters?.(view.filters)
    toast.success(`Applied view "${view.name}"`)
  }

  const handleSaveCurrentView = () => {
    const name = saveViewName.trim()
    if (!name) return
    const filters = dataTableRef.current?.getFilters?.() ?? {}
    const view = { id: Date.now(), name, filters }
    persistViews([...savedViews, view])
    setSaveViewName("")
    setSaveViewDialogOpen(false)
    toast.success("View saved")
  }

  const handleDeleteView = (e, viewId) => {
    e.stopPropagation()
    e.preventDefault()
    persistViews(savedViews.filter((v) => v.id !== viewId))
    toast.success("View removed")
  }

  const RECORD_TAGS_KEY = "modee-pay-record-tags"
  function getRecordTags() {
    try {
      const raw = localStorage.getItem(RECORD_TAGS_KEY)
      if (!raw) return {}
      const parsed = JSON.parse(raw)
      return typeof parsed === "object" ? parsed : {}
    } catch {
      return {}
    }
  }
  function addTagToRecords(recordIds, tag) {
    const tags = getRecordTags()
    const trimmed = tag.trim()
    if (!trimmed) return
    recordIds.forEach((id) => {
      const key = String(id)
      const list = Array.isArray(tags[key]) ? tags[key] : []
      if (!list.includes(trimmed)) list.push(trimmed)
      tags[key] = list
    })
    try {
      localStorage.setItem(RECORD_TAGS_KEY, JSON.stringify(tags))
    } catch (_) {}
  }

  const handleBulkVerify = async () => {
    if (!selectedIds.length) return
    setBulkVerifyLoading(true)
    let ok = 0
    let err = 0
    for (const id of selectedIds) {
      try {
        const res = await verifyRecord(id)
        if (res?.success && res?.verified) ok++
        else err++
      } catch {
        err++
      }
    }
    setBulkVerifyLoading(false)
    dataTableRef.current?.clearSelection?.()
    toast.success(`Verified: ${ok} succeeded, ${err} failed`)
  }

  const handleBulkExport = () => {
    const rows = dataTableRef.current?.getSelectedRows?.() ?? []
    if (!rows.length) return
    const baseName = `logs-selected-${new Date().toISOString().slice(0, 10)}`
    exportLogsToPDF(rows, `${baseName}.pdf`)
    toast.success(`Exported ${rows.length} log${rows.length !== 1 ? "s" : ""}`)
    dataTableRef.current?.clearSelection?.()
  }

  const handleBulkTag = () => {
    const name = tagName.trim()
    if (!name) return
    addTagToRecords(selectedIds, name)
    setTagName("")
    setTagDialogOpen(false)
    toast.success(`Tag "${name}" added to ${selectedIds.length} record${selectedIds.length !== 1 ? "s" : ""}`)
    dataTableRef.current?.clearSelection?.()
  }

  const handleClearSelection = () => {
    dataTableRef.current?.clearSelection?.()
  }

  const handleRowClick = (record) => {
    navigate(`/record/${record.id}`, { state: { record } })
  }

  const handleExportClick = () => {
    setExportDialogOpen(true)
  }

  const handleExport = async (exportType, limit) => {
    setExporting(true)
    await new Promise((r) => setTimeout(r, 50))
    try {
      const data = dataTableRef.current?.getFilteredData?.() ?? []
      const toExport = applyLogLimit(data, limit)
      const baseName = `logs-export-${new Date().toISOString().slice(0, 10)}`
      if (exportType === "pdf") exportLogsToPDF(toExport, `${baseName}.pdf`)
      else if (exportType === "excel") exportLogsToExcel(toExport, `${baseName}.xlsx`)
      else if (exportType === "csv") exportLogsToCSV(toExport, `${baseName}.csv`)
      toast.success(`Export completed (${toExport.length} log${toExport.length !== 1 ? "s" : ""})`)
    } finally {
      setExporting(false)
    }
  }

  const filteredCount = dataTableRef.current?.getFilteredCount?.() ?? 0

  return (
    <div className="space-y-4">
      <DataTable
        ref={dataTableRef}
        onRowClick={handleRowClick}
        onExportClick={handleExportClick}
        savedViews={savedViews}
        onApplyView={handleApplyView}
        onSaveViewClick={() => setSaveViewDialogOpen(true)}
        onDeleteView={handleDeleteView}
      />
      <ExportLogsDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        onExport={handleExport}
        filteredCount={filteredCount}
        exporting={exporting}
      />

      <Dialog open={saveViewDialogOpen} onOpenChange={setSaveViewDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save current view</DialogTitle>
            <DialogDescription>
              Save the current filters as a named view so you can load it later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="view-name">View name</Label>
            <Input
              id="view-name"
              placeholder="e.g. Errors this week"
              value={saveViewName}
              onChange={(e) => setSaveViewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveCurrentView()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveViewDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveCurrentView} disabled={!saveViewName.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={tagDialogOpen} onOpenChange={setTagDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add tag to selected</DialogTitle>
            <DialogDescription>
              Add a tag to {selectedIds.length} selected record{selectedIds.length !== 1 ? "s" : ""}. You can use tags to group or label logs.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="tag-name">Tag name</Label>
            <Input
              id="tag-name"
              placeholder="e.g. Review needed"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleBulkTag()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTagDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkTag} disabled={!tagName.trim()}>
              Add tag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TablePage
