import React from "react"
import { Link, useLocation, Outlet } from "react-router-dom"
import { LayoutDashboard, FileText, User, FileBarChart } from "lucide-react"
import { cn } from "../lib/utils"
import { Separator } from "../components/ui/separator"
import { Breadcrumbs } from "../components/Breadcrumbs"
import logoImg from "../../modde-englishlogo-0.png"

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/logs", label: "Logs", icon: FileText },
  { to: "/reporting", label: "Reporting", icon: FileBarChart },
]

function MainLayout() {
  const location = useLocation()

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Sidebar - light beige */}
      <aside className="w-64 flex-shrink-0 flex flex-col bg-sidebar text-sidebar-foreground shadow-xl">
        <div className="p-6 border-b border-sidebar-foreground/10">
          <Link to="/" className="block hover:opacity-90 transition-opacity" aria-label="MODEE Pay UI home">
            <img src={logoImg} alt="MODEE Pay UI" className="h-16 w-auto max-w-full object-contain object-left mix-blend-multiply" />
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              location.pathname === item.to ||
              (item.to === "/" && (location.pathname === "/" || location.pathname === "/dashboard")) ||
              (item.to === "/logs" && (location.pathname === "/logs" || location.pathname.startsWith("/record/"))) ||
              (item.to === "/reporting" && location.pathname.startsWith("/reporting"))
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all",
                  isActive
                    ? "bg-sidebar-accent/20 text-sidebar-foreground shadow-md ring-1 ring-sidebar-accent/30"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <Separator className="bg-sidebar-foreground/10" />
        <div className="p-4">
          <div className="flex items-center gap-2 rounded-xl px-4 py-3 bg-sidebar-foreground/5 border border-sidebar-foreground/10 text-sidebar-foreground">
            <User className="h-5 w-5 shrink-0 text-sidebar-foreground/80" />
            <span className="text-sm font-medium truncate">User</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <main className="flex-1 min-h-0 overflow-auto p-6">
          <Breadcrumbs />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
