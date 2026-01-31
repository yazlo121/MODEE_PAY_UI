import React, { createContext, useContext, useState, useCallback } from "react"
import { createPortal } from "react-dom"
import { cn } from "../lib/utils"

const ToastContext = createContext(null)

const TOAST_DURATION = 4000

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((variant, message) => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, variant, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, TOAST_DURATION)
  }, [])

  const toast = useCallback(
    {
      success: (msg) => addToast("success", msg),
      error: (msg) => addToast("error", msg),
    },
    [addToast]
  )

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
            aria-live="polite"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "pointer-events-auto rounded-lg border shadow-lg px-4 py-3 text-sm animate-in slide-in-from-right-5",
                  t.variant === "success" &&
                    "bg-success/95 text-white border-success",
                  t.variant === "error" &&
                    "bg-destructive/95 text-destructive-foreground border-destructive"
                )}
              >
                {t.message}
              </div>
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast must be used within ToastProvider")
  return ctx.toast
}
