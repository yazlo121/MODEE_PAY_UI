import React from "react"
import { parseLogBody } from "../utils/parseLogBody"
import { cn } from "../lib/utils"

/**
 * Displays log body with parsed message and key-value pairs in a readable, monospaced layout.
 */
function LogViewer({ body, className }) {
  if (!body) {
    return (
      <pre className={cn("rounded-md border border-border bg-muted/30 p-4 text-sm text-muted-foreground font-mono", className)}>
        No log body
      </pre>
    )
  }

  const parsed = parseLogBody(body)

  return (
    <div className={cn("rounded-xl border border-border bg-muted/20 overflow-hidden", className)}>
      <div className="border-b border-border bg-info/10 px-4 py-2">
        <span className="text-xs font-semibold text-info uppercase tracking-wider">
          Parsed log
        </span>
      </div>
      <div className="p-4 font-mono text-sm space-y-4">
        {parsed.mainMessage && (
          <div>
            <span className="text-muted-foreground select-none">Message: </span>
            <span className="text-foreground">{parsed.mainMessage}</span>
          </div>
        )}
        {Object.keys(parsed.extractedFields).length > 0 && (
          <div className="space-y-1.5">
            {Object.entries(parsed.extractedFields).map(([key, value]) => (
              <div key={key} className="flex flex-wrap gap-x-2 gap-y-0">
                <span className="text-muted-foreground select-none shrink-0">{key}:</span>
                <span className="text-foreground break-all">{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-border bg-info/10 px-4 py-2">
        <span className="text-xs font-semibold text-info uppercase tracking-wider">
          Raw
        </span>
      </div>
      <pre className="p-4 text-xs text-muted-foreground overflow-x-auto whitespace-pre-wrap break-words font-mono border-t border-border">
        {parsed.rawBody}
      </pre>
    </div>
  )
}

export default LogViewer
