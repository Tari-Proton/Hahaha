import { useState } from 'react'

const NOTES = Array.from({ length: 11 }, (_, i) => i)

export default function Notation({ onValidate }: { onValidate: (rating: number) => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-black">Alors ?</h1>
      <p className="text-lg">Ta note en un geste :</p>
      <div className="grid w-full max-w-sm grid-cols-4 gap-2">
        {NOTES.map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`Note ${n} sur 10`}
            aria-pressed={selected === n}
            onClick={() => setSelected(n)}
            className={`rounded-xl py-4 text-xl font-black shadow active:scale-95 ${
              selected === n ? 'bg-ink text-signature' : 'bg-white/70 text-ink'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={selected === null}
        onClick={() => selected !== null && onValidate(selected)}
        className="rounded-2xl bg-ink px-12 py-4 text-xl font-black text-signature shadow-lg active:scale-95 disabled:opacity-40"
      >
        Valider ma note
      </button>
    </section>
  )
}
