import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      data-testid={props.id ? `input-${props.id}` : "text-input"}
      className={cn(
        "form-input disabled:cursor-not-allowed disabled:opacity-50 file:border-0 file:bg-transparent",
        "aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
