import React from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { cn } from "../lib/utils"

export function Breadcrumbs({ className }) {
  const location = useLocation()
  const params = useParams()
  const pathname = location.pathname

  const items = []
  items.push({ label: "Dashboard", to: "/" })
  if (pathname === "/" || pathname === "/dashboard") {
    // Only Dashboard
  } else if (pathname === "/logs") {
    items.push({ label: "Logs", to: "/logs" })
  } else if (pathname.startsWith("/record/") && params.id) {
    items.push({ label: "Logs", to: "/logs" })
    items.push({ label: `Record #${params.id}`, to: null })
  } else if (pathname.startsWith("/reporting")) {
    items.push({ label: "Reporting", to: "/reporting" })
  }

  if (items.length <= 1) return null

  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center gap-1.5 text-sm text-muted-foreground mb-4", className)}>
      {items.map((item, i) => (
        <React.Fragment key={item.to ?? i}>
          {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />}
          {item.to ? (
            <Link
              to={item.to}
              className="hover:text-foreground transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground font-medium">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}
