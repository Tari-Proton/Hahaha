import { useSettings } from '../settings/SettingsContext'
import { isDemoMode } from '../demo/demo'
import { lastSession, loadSessions } from '../session/storage'

export default function Accueil({ onLancer }: { onLancer: () => void }) {
  const { settings } = useSettings()
  const last = lastSession(loadSessions())
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-black">Ma dose du jour</h1>
      <p className="text-lg">3 minutes chrono pour viser le 10/10.</p>
      {isDemoMode(settings) && (
        <p className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-signature">
          Mode démo actif
        </p>
      )}
      {last && (
        <p className="rounded-full bg-white/70 px-4 py-2 text-sm font-bold">
          Dernière note : {last.rating}/10
        </p>
      )}
      <button
        type="button"
        onClick={onLancer}
        className="rounded-2xl bg-ink px-12 py-5 text-2xl font-black text-signature shadow-lg active:scale-95"
      >
        LANCER
      </button>
    </section>
  )
}
