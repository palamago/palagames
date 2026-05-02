import Link from "next/link";

import { PlatformDashEntry } from "@/app/games/platform-dash/PlatformDashEntry";

export default function PlatformDashPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[980px] flex-col px-4 py-4 md:px-6">
        <div className="mb-3">
          <Link href="/" className="text-sm text-emerald-400 hover:text-emerald-300">
            ← Volver al catálogo
          </Link>
        </div>
        <PlatformDashEntry />
      </div>
    </main>
  );
}
