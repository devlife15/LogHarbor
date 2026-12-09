import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[13px] font-medium whitespace-nowrap transition-all duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-1 focus-visible:ring-offset-canvas active:translate-y-[0.5px] disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(91,92,246,0.32),inset_0_1px_0_rgba(255,255,255,0.22)] hover:bg-brand-hover",
        lime:
          "bg-brand-lime text-slate-950 font-semibold shadow-2xs hover:brightness-95",
        secondary:
          "border-border bg-secondary text-secondary-foreground shadow-2xs hover:border-border-strong hover:bg-surface-hover hover:text-foreground",
        outline:
          "border-border bg-panel/60 text-foreground-secondary hover:border-border-strong hover:bg-surface-hover hover:text-foreground dark:bg-transparent",
        ghost:
          "text-foreground-secondary hover:bg-surface-hover hover:text-foreground",
        destructive:
          "border-signal-error/25 bg-signal-error/10 text-signal-error hover:border-signal-error/40 hover:bg-signal-error/18",
        "destructive-solid":
          "bg-red-600 text-white hover:bg-red-500",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-6 gap-1 rounded-md px-2 text-[11px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1.5 rounded-md px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        default: "h-8 gap-1.5 px-3",
        lg: "h-9 gap-2 px-3.5 text-sm",
        icon: "size-8",
        "icon-sm": "size-7",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
