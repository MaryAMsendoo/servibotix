"use client";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-brand-50 flex flex-col items-center justify-center p-4">
      {/* Brand header */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="w-12 h-12 bg-brand-800 rounded-2xl flex items-center justify-center shadow-md">
          <span className="text-white font-bold text-xl">S</span>
        </div>
        <span className="text-2xl font-bold text-brand-800 tracking-tight">ServiBotix</span>
        <span className="text-sm text-brand-600">WhatsApp Sales Automation</span>
      </div>

      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-brand-100 p-8">
        {children}
      </div>

      <p className="mt-6 text-xs text-gray-400">
        © {new Date().getFullYear()} ServiBotix. All rights reserved.
      </p>
    </div>
  );
}
