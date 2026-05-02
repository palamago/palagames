import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10">
        <header className="mb-10">
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-300">PalaGames</p>
          <h1 className="mt-2 text-4xl font-extrabold">Mini plataforma de juegos web</h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Juegos gratuitos, rápidos y experimentales. Cada juego busca una mecánica distinta.
          </p>
        </header>
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-cyan-600/50 bg-slate-900/70 p-6 shadow-lg shadow-cyan-900/20">
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">Juego #1</p>
            <h2 className="mt-2 text-2xl font-bold">Mundial 2026 Simulator</h2>
            <p className="mt-3 text-slate-300">
              48 países en una arena física con obstáculos, rebotes y eliminación por salidas.
              Sobrevive y corona al campeón.
            </p>
            <Link
              href="/games/worldcup-2026"
              className="mt-6 inline-flex rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Entrar al juego
            </Link>
          </article>
          <article className="rounded-2xl border border-emerald-700/55 bg-green-950/60 p-6 shadow-lg shadow-emerald-900/30">
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-400">Juego #2</p>
            <h2 className="mt-2 text-2xl font-bold">Pixel Dash</h2>
            <p className="mt-3 text-slate-300">
              Plataformas tipo Mario: salta pozos y pinchos, evita enemigos y recorre metros hasta la
              bandera. Personajes sprite pixel art gratuitos CraftPix — elige uno de tres héroes.
            </p>
            <Link
              href="/games/platform-dash"
              className="mt-6 inline-flex rounded-lg bg-emerald-400 px-4 py-2 font-semibold text-green-950 transition hover:bg-emerald-300"
            >
              Jugar Pixel Dash
            </Link>
          </article>
        </section>
      </div>
    </main>
  );
}
