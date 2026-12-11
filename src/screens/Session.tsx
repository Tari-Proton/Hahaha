import { DEMO_CONTENTS } from '../demo/demo'

export default function Session() {
  return (
    <section className="flex flex-col gap-4 p-6">
      <h1 className="text-3xl font-black">Session</h1>
      <p className="text-lg font-semibold">Lot 1 — le moteur de session arrive ici.</p>
      <h2 className="mt-4 text-sm font-bold uppercase tracking-wide">Contenus démo d'exemple</h2>
      <ul className="flex flex-col gap-3">
        {DEMO_CONTENTS.map((c) => (
          <li key={c.id} className="rounded-xl bg-white/60 p-4 shadow">
            <p className="text-xs font-bold uppercase text-ink/60">{c.label}</p>
            <p className="mt-1">{c.texte}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
