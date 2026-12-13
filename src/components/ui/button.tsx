import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// "Retro Arcade" buttons (docs/Design-System-FBI.md 3). `default`, `outline` and `destructive`
// are the shadcn names that existing components use; they look like the arcade variants.
const buttonVariants = cva(
  "px-btn inline-flex items-center justify-center gap-2.5 whitespace-nowrap font-pixel text-[0.75rem] uppercase tracking-[1px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        primary: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        ghost: "bg-card text-text-2",
        outline: "bg-card text-text-2",
        highlight: "bg-yellow-arcade text-ink-dark",
        info: "bg-cyan-arcade text-background",
        destructive: "bg-destructive text-white",
        // A link is not a raised control: no bevel, no frame.
        link: "m-0! shadow-none! text-cyan-arcade underline underline-offset-4",
      },
      size: {
        default: "min-h-12 px-5 py-2",
        sm: "min-h-11 px-4 py-2 text-[0.625rem]",
        lg: "min-h-[3.75rem] px-6 py-3 text-[0.875rem]",
        icon: "size-11",
        "icon-sm": "size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
