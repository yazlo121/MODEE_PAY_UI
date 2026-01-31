import React, { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { Label } from "./ui/label"
import { Input } from "./ui/input"
import { RadioGroup, RadioGroupItem } from "./ui/radio-group"
import { Loader2 } from "lucide-react"

const EXPORT_TYPES = [
  { value: "pdf", label: "PDF" },
  { value: "excel", label: "Excel" },
  { value: "csv", label: "CSV" },
]

const LOG_COUNTS = [
  { value: 100, label: "100" },
  { value: 500, label: "500" },
  { value: 1000, label: "1000" },
  { value: "custom", label: "Custom" },
  { value: "all", label: "All Logs" },
]

function ExportLogsDialog({ open, onOpenChange, onExport, filteredCount, exporting = false }) {
  const [exportType, setExportType] = useState("pdf")
  const [logCountOption, setLogCountOption] = useState("1000")
  const [customCount, setCustomCount] = useState("")

  const getEffectiveLimit = () => {
    if (logCountOption === "all") return null
    if (logCountOption === "custom") {
      const n = parseInt(customCount, 10)
      return isNaN(n) || n < 1 ? null : Math.min(n, filteredCount ?? n)
    }
    const n = parseInt(logCountOption, 10)
    return isNaN(n) ? null : n
  }

  const handleExport = async () => {
    const limit = getEffectiveLimit()
    if (!limitValid || exporting) return
    try {
      const result = onExport?.(exportType, limit)
      if (result && typeof result.then === "function") {
        await result
      }
    } finally {
      onOpenChange?.(false)
      setExportType("pdf")
      setLogCountOption("1000")
      setCustomCount("")
    }
  }

  const limitValid =
    logCountOption !== "custom" ||
    (customCount !== "" && !isNaN(parseInt(customCount, 10)) && parseInt(customCount, 10) >= 1)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Logs</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Export will use the current applied filters. Total matching: {filteredCount ?? 0} logs.
        </p>
        <div className="space-y-6 py-2">
          <div className="space-y-3">
            <Label>Export type</Label>
            <RadioGroup
              value={exportType}
              onValueChange={setExportType}
              className="flex flex-wrap gap-4"
            >
              {EXPORT_TYPES.map((t) => (
                <div key={t.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={t.value} id={`type-${t.value}`} />
                  <Label htmlFor={`type-${t.value}`} className="font-normal cursor-pointer">
                    {t.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          <div className="space-y-3">
            <Label>How many logs</Label>
            <RadioGroup
              value={String(logCountOption)}
              onValueChange={(v) => setLogCountOption(String(v))}
              className="space-y-2"
            >
              {LOG_COUNTS.map((opt) => (
                <div key={String(opt.value)} className="flex items-center space-x-2">
                  <RadioGroupItem value={String(opt.value)} id={`count-${opt.value}`} />
                  <Label htmlFor={`count-${opt.value}`} className="font-normal cursor-pointer">
                    {opt.label}
                  </Label>
                  {opt.value === "custom" && (
                    <Input
                      type="number"
                      min={1}
                      max={filteredCount ?? 10000}
                      value={customCount}
                      onChange={(e) => setCustomCount(e.target.value)}
                      placeholder="Number"
                      className="w-24 h-8 ml-2"
                      disabled={logCountOption !== "custom"}
                    />
                  )}
                </div>
              ))}
            </RadioGroup>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={exporting}>
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handleExport} disabled={!limitValid || exporting}>
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Exporting…
              </>
            ) : (
              "Export"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ExportLogsDialog
