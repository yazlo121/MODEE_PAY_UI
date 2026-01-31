import * as React from "react"
import { cn } from "../../lib/utils"

function Dialog({ open, onOpenChange, children }) {
  return (
    <DialogContext.Provider value={{ open, onOpenChange }}>
      {children}
    </DialogContext.Provider>
  )
}

const DialogContext = React.createContext(null)

function DialogTrigger({ asChild, children, ...props }) {
  const context = React.useContext(DialogContext)
  const child = React.Children.only(children)
  if (asChild && React.isValidElement(child)) {
    return React.cloneElement(child, {
      ...props,
      onClick: (e) => {
        child.props.onClick?.(e)
        context?.onOpenChange?.(true)
      },
    })
  }
  return (
    <button type="button" onClick={() => context?.onOpenChange?.(true)} {...props}>
      {children}
    </button>
  )
}

function DialogPortal({ children }) {
  return children
}

function DialogOverlay({ className, ...props }) {
  const context = React.useContext(DialogContext)
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className
      )}
      data-state={context?.open ? "open" : "closed"}
      onClick={() => context?.onOpenChange?.(false)}
      {...props}
    />
  )
}

function DialogContent({ className, children, ...props }) {
  const context = React.useContext(DialogContext)
  if (!context?.open) return null
  return (
    <DialogPortal>
      <DialogOverlay />
      <div
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:rounded-lg",
          className
        )}
        data-state={context?.open ? "open" : "closed"}
        onClick={(e) => e.stopPropagation()}
        {...props}
      >
        {children}
      </div>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }) {
  return (
    <h2
      className={cn("text-lg font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }) {
  return (
    <p
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function DialogClose({ className, children, ...props }) {
  const context = React.useContext(DialogContext)
  return (
    <button
      type="button"
      onClick={() => context?.onOpenChange?.(false)}
      className={className}
      {...props}
    >
      {children}
    </button>
  )
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
}
