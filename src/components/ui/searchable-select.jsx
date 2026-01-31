import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "../../lib/utils"

/**
 * Searchable dropdown: type to filter options, click to select.
 * options: { value: string, label: string }[]
 */
function SearchableSelect({
  value,
  onValueChange,
  options = [],
  placeholder = "Select...",
  className,
  triggerClassName,
  emptyMessage = "No matches",
}) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")
  const wrapperRef = React.useRef(null)
  const inputRef = React.useRef(null)
  const measureRef = React.useRef(null)
  const [contentWidth, setContentWidth] = React.useState(null)

  const selectedOption = options.find((o) => o.value === value)
  const displayWhenClosed = selectedOption ? selectedOption.label : placeholder

  const filteredOptions = React.useMemo(() => {
    const q = (inputValue || "").trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        (opt.label || "").toLowerCase().includes(q) ||
        String(opt.value || "").toLowerCase().includes(q)
    )
  }, [options, inputValue])

  // Width of longest option label (so dropdown = that width, no truncation)
  const longestLabel = React.useMemo(() => {
    if (!options.length) return ""
    return options.reduce((a, b) => ((a?.label?.length ?? 0) >= (b?.label?.length ?? 0) ? a : b)).label ?? ""
  }, [options])

  React.useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
        setInputValue("")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  React.useEffect(() => {
    if (open) {
      setInputValue("")
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  // Measure width of longest option (same font/size as options)
  React.useEffect(() => {
    if (!measureRef.current) return
    const w = measureRef.current.getBoundingClientRect().width
    setContentWidth(Math.ceil(w))
  }, [longestLabel, options])

  const handleSelect = (opt) => {
    onValueChange?.(opt.value)
    setOpen(false)
    setInputValue("")
  }

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false)
      setInputValue("")
    }
  }

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      {/* Hidden measure: width of longest option */}
      <span
        ref={measureRef}
        aria-hidden
        className="invisible absolute whitespace-nowrap text-sm px-3 py-2 pointer-events-none -top-[9999px]"
      >
        {longestLabel || placeholder}
      </span>
      {/* Trigger row: fixed height (h-9), never pushes layout */}
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 overflow-hidden",
            !selectedOption && "text-muted-foreground",
            triggerClassName
          )}
        >
          <span className="flex-1 min-w-0 truncate text-left">{displayWhenClosed}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      ) : (
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={cn(
            "flex h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-sm ring-2 ring-ring ring-offset-2 ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-0",
            triggerClassName
          )}
        />
      )}
      {/* Dropdown list: width = measured longest option, no truncation */}
      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-1 rounded-lg border border-input bg-background shadow-lg"
          style={{ width: contentWidth ? `${contentWidth}px` : undefined, minWidth: "100%" }}
        >
          <div className="max-h-[220px] overflow-auto overflow-x-visible p-1">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-sm text-muted-foreground">{emptyMessage}</div>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className={cn(
                    "w-full rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:outline-none whitespace-nowrap",
                    opt.value === value && "bg-accent/50 font-medium"
                  )}
                >
                  {opt.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export { SearchableSelect }
