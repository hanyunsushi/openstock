"use client"

import * as React from "react"
import { AnchoredPanel, useAnchor, usePanelPlacement } from "./anchored-panel"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/lib/utils"
import { useApplicationRuntime } from '@/components/ApplicationRuntime'

function Popover({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <AnchoredPanel><PopoverPrimitive.Root data-slot="popover" {...props} /></AnchoredPanel>
}

function PopoverTrigger({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger ref={useAnchor()} data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  className,
  align = "center",
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const runtime = useApplicationRuntime()
  const place = usePanelPlacement()
  return (
    <PopoverPrimitive.Portal container={runtime?.portal}>
      <PopoverPrimitive.Content
        ref={place}
        avoidCollisions={false}
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "bg-popover text-popover-foreground anchored-surface z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-md border p-4 shadow-md outline-hidden",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}

function PopoverAnchor({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor }
