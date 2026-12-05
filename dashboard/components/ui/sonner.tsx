"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "elevated-surface !rounded-lg !border !border-white/12 !bg-[#18181C] !text-[#F4F4F6] !text-xs !shadow-2xl",
          title: "!text-[12px] !font-medium !text-[#F4F4F6]",
          description: "!text-[11px] !text-[#A1A1AA]",
          actionButton:
            "!bg-[#F4F4F6] !text-[#0A0A0B] !text-[11px] !font-medium !rounded-md",
          cancelButton:
            "!bg-white/[0.06] !text-[#A1A1AA] !text-[11px] !rounded-md",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
