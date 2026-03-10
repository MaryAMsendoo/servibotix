"use client";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 bg-gradient-to-br from-brand-50 via-white to-slate-50 overflow-hidden">
      {/* Decorative blur orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] bg-brand-200/30 rounded-full blur-[120px]" />
        <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] bg-brand-100/40 rounded-full blur-[120px]" />
      </div>

      {/* Brand header */}
      <div className="mb-8 flex flex-col items-center gap-2 animate-fade-up">
        <div className="relative mb-1">
          <div className="w-14 h-14 bg-gradient-to-br from-brand-600 to-brand-900 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-900/20">
            <span className="text-white font-bold text-2xl">S</span>
          </div>
        </div>
        <span className="text-2xl font-bold text-gray-900 tracking-tight">ServiBotix</span>
        <span className="text-sm text-brand-600 font-medium">WhatsApp Sales Automation</span>
      </div>

      {/* Card */}
      <div
        className="animate-fade-up w-full max-w-md bg-white/90 glass rounded-2xl shadow-xl shadow-gray-300/40 border border-gray-100 p-8"
        style={{ animationDelay: "60ms" }}
      >
        {children}
      </div>

      <p className="mt-6 text-xs text-gray-400 animate-fade-in" style={{ animationDelay: "200ms" }}>
        © {new Date().getFullYear()} ServiBotix. All rights reserved.
      </p>
    </div>
  );
}
