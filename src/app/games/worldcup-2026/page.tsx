import Link from "next/link";
import { WorldCupEntry } from "@/app/games/worldcup-2026/WorldCupEntry";

export default function WorldCup2026Page() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col px-4 py-4 md:px-6">
        <div className="mb-3">
          <Link href="/" className="text-sm text-cyan-300 hover:text-cyan-200">
            ← Volver al catálogo
          </Link>
        </div>
        <WorldCupEntry />
      </div>
    </main>
  );
}
