import { useSettings } from '../settings/SettingsContext'

export default function Parametres() {
  const { settings, update } = useSettings()
  return (
    <section className="flex flex-col gap-5 p-6">
      <h1 className="text-3xl font-black">Paramètres</h1>

      <label className="flex flex-col gap-1 text-sm font-bold" htmlFor="champ-cle">
        Clé API Mistral
        <input
          id="champ-cle"
          type="password"
          autoComplete="off"
          placeholder="sk-…"
          value={settings.apiKey}
          onChange={(e) => update({ apiKey: e.target.value })}
          className="rounded-xl border-2 border-ink/20 bg-white/70 p-3 font-normal"
        />
        <span className="text-xs font-normal text-ink/60">
          Stockée uniquement dans ce navigateur, jamais affichée ni journalisée.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm font-bold" htmlFor="champ-modele">
        Modèle
        <input
          id="champ-modele"
          type="text"
          value={settings.model}
          onChange={(e) => update({ model: e.target.value })}
          className="rounded-xl border-2 border-ink/20 bg-white/70 p-3 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-bold" htmlFor="champ-relay">
        URL du relay
        <input
          id="champ-relay"
          type="url"
          value={settings.relayUrl}
          onChange={(e) => update({ relayUrl: e.target.value })}
          className="rounded-xl border-2 border-ink/20 bg-white/70 p-3 font-normal"
        />
      </label>

      <label className="flex items-center gap-3 text-sm font-bold" htmlFor="champ-demo">
        <input
          id="champ-demo"
          type="checkbox"
          checked={settings.demoMode}
          onChange={(e) => update({ demoMode: e.target.checked })}
          className="h-5 w-5 accent-ink"
        />
        Mode démo (aucun appel réseau)
      </label>
    </section>
  )
}
