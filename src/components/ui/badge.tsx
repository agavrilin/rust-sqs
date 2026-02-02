import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-macos-blue text-white shadow-sm",
        secondary: "border-transparent bg-macos-gray-100 text-macos-gray-700",
        destructive: "border-transparent bg-macos-red text-white shadow-sm",
        outline: "text-foreground border-macos-gray-300",
        success: "border-transparent bg-macos-green text-white shadow-sm",
        warning: "border-transparent bg-macos-orange text-white shadow-sm",
        purple: "border-transparent bg-macos-purple text-white shadow-sm",
        teal: "border-transparent bg-macos-teal text-white shadow-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
