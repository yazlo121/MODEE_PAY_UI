import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "../../lib/utils"
import { Button } from "./button"

function Pagination({ className, ...props }) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      className={cn("flex items-center justify-center gap-2", className)}
      {...props}
    />
  )
}

function PaginationContent({ className, ...props }) {
  return <ul className={cn("flex flex-row items-center gap-2", className)} {...props} />
}

function PaginationItem({ ...props }) {
  return <li {...props} />
}

function PaginationPrevious({ className, onClick, disabled, ...props }) {
  return (
    <PaginationItem>
      <Button
        variant="outline"
        size="icon"
        className={cn("h-8 w-8", className)}
        onClick={onClick}
        disabled={disabled}
        {...props}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
    </PaginationItem>
  )
}

function PaginationNext({ className, onClick, disabled, ...props }) {
  return (
    <PaginationItem>
      <Button
        variant="outline"
        size="icon"
        className={cn("h-8 w-8", className)}
        onClick={onClick}
        disabled={disabled}
        {...props}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </PaginationItem>
  )
}

function PaginationLabel({ className, ...props }) {
  return (
    <span className={cn("text-sm text-muted-foreground px-2", className)} {...props} />
  )
}

export { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLabel }
