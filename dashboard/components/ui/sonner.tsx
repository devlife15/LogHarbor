"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/app/providers/theme-provider";

function Toaster(props: ToasterProps) {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "elevated-surface !rounded-xl !border !border-border-strong !bg-popover !text-popover-foreground !text-xs !shadow-2xl",
          title: "!text-[12px] !font-semibold !text-popover-foreground",
          description: "!text-[11px] !text-muted-foreground",
          actionButton:
            "!bg-primary !text-primary-foreground !text-[11px] !font-medium !rounded-md",
          cancelButton:
            "!bg-surface-hover !text-foreground-secondary !text-[11px] !rounded-md",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
