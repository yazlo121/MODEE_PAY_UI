import * as React from "react"
import { cn } from "../../lib/utils"

function Select({ className, value, onValueChange, children, ...props }) {
  const [open, setOpen] = React.useState(false)
  const selectRef = React.useRef(null)

  React.useEffect(() => {
    function handleClickOutside(e) {
      if (selectRef.current && !selectRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const context = {
    value,
    onValueChange: (v) => {
      onValueChange?.(v)
      setOpen(false)
    },
    open,
    setOpen,
  }

  return (
    <SelectContext.Provider value={context}>
      <div ref={selectRef} className={cn("relative", className)} {...props}>
        {children}
      </div>
    </SelectContext.Provider>
  )
}

const SelectContext = React.createContext(null)

function SelectTrigger({ className, children, ...props }) {
  const context = React.useContext(SelectContext)
  return (
    <button
      type="button"
      className={cn(
        "flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 overflow-hidden",
        className
      )}
      onClick={() => context?.setOpen?.(!context.open)}
      {...props}
    >
      {children}
      <ChevronDown className="h-4 w-4 opacity-50" />
    </button>
  )
}

function SelectContent({ className, children, ...props }) {
  const context = React.useContext(SelectContext)
  if (!context?.open) return null
  return (
    <div
      className={cn(
        "absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

function SelectItem({ className, value, children, ...props }) {
  const context = React.useContext(SelectContext)
  const isSelected = context?.value === value
  return (
    <div
      role="option"
      aria-selected={isSelected}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        isSelected && "bg-accent",
        className
      )}
      onClick={() => context?.onValueChange?.(value)}
      {...props}
    >
      {children}
    </div>
  )
}

function ChevronDown(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export { Select, SelectTrigger, SelectContent, SelectItem }
