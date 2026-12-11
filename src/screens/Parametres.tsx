import { useState } from 'react'
import { useSettings } from '../settings/SettingsContext'
import { probeRelay, type ProbeResult } from '../session/relay'

const DEMO_FORCEE = import.meta.env.VITE_FORCE_DEMO === 'true'

export default function Parametres() {
  const { settings, update } = useSettings()
  const [testState, setTestState] = useState<'idle' | 'running' | ProbeResult>('idle')

  const testerConnexion = async () => {
    setTestState('running')
    const result = await probeRelay(settings.relayUrl, settings.apiKey, settings.model)
    setTestState(result)
  }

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

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={testerConnexion}
          disabled={DEMO_FORCEE || testState === 'running'}
          className="rounded-xl bg-ink px-4 py-3 font-bold text-signature active:scale-95 disabled:opacity-40"
        >
          {testState === 'running' ? 'Test en cours…' : 'Tester la connexion'}
        </button>
        {DEMO_FORCEE && (
          <p className="text-xs text-ink/60">Test désactivé : build CI en mode démo forcée.</p>
        )}
        {testState !== 'idle' && testState !== 'running' && (
          <p role="status" className={`text-sm font-semibold ${testState.ok ? 'text-green-700' : 'text-red-700'}`}>
            {testState.ok ? '✅ ' : '❌ '}
            {testState.detail}
          </p>
        )}
      </div>
    </section>
  )
}
