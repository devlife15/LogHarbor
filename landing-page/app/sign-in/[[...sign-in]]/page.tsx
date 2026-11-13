import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className="relative flex h-screen w-full items-center justify-center overflow-hidden bg-[#070809]">
      {/* Background Grid */}
      <div className="z-0 absolute inset-0">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(8.333%-1px),rgba(255,255,255,0.055)_calc(8.333%-1px),rgba(255,255,255,0.055)_8.333%)] opacity-35" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(ellipse_65%_78%_at_50%_100%,rgba(182,242,46,0.10)_0%,rgba(92,118,37,0.06)_30%,rgba(7,8,9,0)_72%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-linear-to-t from-white/18 via-white/5 to-transparent" />
      </div>

      <div className="z-10 relative flex flex-col items-center gap-6 w-full max-w-100">
        <Suspense
          fallback={
            <div
              className="h-130 w-full rounded-3xl border border-white/5 bg-[#0A0A0A]/50"
              aria-hidden="true"
            />
          }
        >
          <SignIn
            signUpUrl="/sign-up"
            appearance={{
            variables: {
              colorPrimary: "#B6F22E",
              colorBackground: "#0B0C0F",
              borderRadius: "0.75rem",
            },
            elements: {
              rootBox: "w-full",
              card: "bg-[#0B0C0F]/85 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/40 p-8 rounded-3xl",
              headerTitle: "text-xl font-semibold tracking-tight !text-white",
              headerSubtitle: "text-sm !text-white/45",
              formFieldLabel:
                "text-xs font-medium !text-white/50 uppercase tracking-wide",
              formFieldInput:
                "!bg-white/5 !border-white/10 !text-white placeholder:!text-white/25 focus:!border-white/20 focus:!ring-0 transition-all duration-200 h-10",
              socialButtonsBlockButton:
                "!bg-white/5 !border-white/10 !text-white/70 hover:!bg-white/10 hover:!text-white transition-all duration-200 h-10",
              socialButtonsBlockButtonText: "font-medium text-sm",
              dividerLine: "!bg-white/10",
              dividerText:
                "!text-white/30 text-xs font-medium uppercase tracking-wider !bg-[#0B0C0F]",
              formButtonPrimary:
                "!bg-white hover:!bg-white/85 !text-black font-semibold shadow-none transition-colors duration-200 h-10",
              footerActionLink:
                "!text-[#B6F22E] hover:!text-white font-medium transition-colors",
              formFieldAction:
                "!text-[#B6F22E] hover:!text-white font-medium text-xs transition-colors",
            },
            }}
          />
        </Suspense>
      </div>
    </div>
  );
}
