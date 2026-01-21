import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, helperText, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    const input = (
      <input
        type={type}
        id={inputId}
        className={cn(
          "flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 py-2 text-sm ring-offset-[hsl(var(--background))] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[hsl(var(--muted-foreground))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-[hsl(var(--destructive))] focus-visible:ring-[hsl(var(--destructive))]",
          className
        )}
        ref={ref}
        {...props}
      />
    )

    if (!label && !error && !helperText) {
      return input
    }

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-[hsl(var(--foreground))]"
          >
            {label}
          </label>
        )}
        {input}
        {error && (
          <span className="text-xs text-[hsl(var(--destructive))]">{error}</span>
        )}
        {helperText && !error && (
          <span className="text-xs text-[hsl(var(--muted-foreground))]">{helperText}</span>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
export default Input
