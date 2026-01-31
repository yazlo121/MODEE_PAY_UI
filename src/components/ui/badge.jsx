import * as React from "react"
import { cn } from "../../lib/utils"

const badgeVariants = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  destructive: "border-transparent bg-destructive text-destructive-foreground",
  outline: "text-foreground border-border",
  success: "border-transparent bg-success/15 text-success font-semibold dark:bg-success/25 dark:text-emerald-300",
  warning: "border-transparent bg-warning/15 text-warning font-semibold dark:bg-warning/25 dark:text-amber-300",
  info: "border-transparent bg-info/15 text-info font-semibold dark:bg-info/25 dark:text-emerald-300",
}

function Badge({ className, variant = "default", ...props }) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
