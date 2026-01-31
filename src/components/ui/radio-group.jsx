import * as React from "react"
import { cn } from "../../lib/utils"

const RadioGroupContext = React.createContext(null)

function RadioGroup({ value, onValueChange, className, children, ...props }) {
  return (
    <RadioGroupContext.Provider value={{ value: String(value), onValueChange }}>
      <div role="radiogroup" className={cn("grid gap-2", className)} {...props}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  )
}

function RadioGroupItem({ value, id, className, ...props }) {
  const context = React.useContext(RadioGroupContext)
  const checked = context?.value === String(value)
  return (
    <input
      type="radio"
      id={id}
      value={value}
      checked={checked}
      onChange={() => context?.onValueChange?.(value)}
      className={cn(
        "h-4 w-4 rounded-full border border-input accent-success focus:ring-2 focus:ring-ring",
        className
      )}
      {...props}
    />
  )
}

export { RadioGroup, RadioGroupItem }
