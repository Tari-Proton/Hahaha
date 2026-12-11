import { useState } from 'react'
import {
  isProfileEmpty,
  loadProfile,
  resetProfile,
  saveProfile,
  withManualOverride,
  type HumorProfile,
  type ProfileField,
} from '../profile/profile'
import { loadSessions } from '../session/storage'

function BadgeManuel() {
  return (
    <span className="rounded-full bg-signature px-2 py-0.5 text-xs font-black text-ink">
      manuel
    </span>
  )
}

function ChampAvecBadge({
  titre,
  field,
  profile,
  children,
}: {
  titre: string
  field: ProfileField
  profile: HumorProfile
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-white/70 p-4 shadow">
      <h2 className="flex items-center gap-2 text-lg font-black">
        {titre}
        {profile.manualOverrides.includes(field) && <BadgeManuel />}
      </h2>
      {children}
    </div>
  )
}

export default function Profil() {
  const [profile, setProfile] = useState<HumorProfile>(() => loadProfile())
  const [themeInput, setThemeInput] = useState('')
  const [styleInput, setStyleInput] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const sessionCount = loadSessions().length
  const vide = sessionCount === 0 && isProfileEmpty(profile)

  const update = (next: HumorProfile) => {
    setProfile(next)
    saveProfile(next)
  }

  const ajouter = (field: 'themes' | 'styles', valeur: string, setValeur: (v: string) => void) => {
    const v = valeur.trim()
    if (v.length === 0 || profile[field].includes(v)) return
    update(withManualOverride(profile, field, [...profile[field], v]))
    setValeur('')
  }

  const retirer = (field: 'themes' | 'styles', valeur: string) => {
    update(
      withManualOverride(
        profile,
        field,
        profile[field].filter((x) => x !== valeur),
      ),
    )
  }

  const confirmerReset = () => {
    update(resetProfile(loadSessions()))
    setConfirmReset(false)
  }

  return (
    <section className="flex flex-col gap-4 p-6">
      <h1 className="text-3xl font-black">Profil</h1>

      {vide ? (
        <p className="rounded-2xl bg-white/70 p-4 text-center text-lg font-semibold">
          Rien ici pour l’instant… même ton profil d’humour attend sa première blague. Lance une
          session, note-la, et je devine ce qui te fait rire ! 🎭
        </p>
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl bg-white/70 p-4 shadow">
          {profile.tone && <p className="text-lg font-bold">« {profile.tone} »</p>}
          {profile.themes.length > 0 && (
            <p className="text-sm text-ink/80">Thèmes : {profile.themes.join(', ')}</p>
          )}
          {profile.styles.length > 0 && (
            <p className="text-sm text-ink/80">Styles qui font rire : {profile.styles.join(', ')}</p>
          )}
          <p className="text-sm font-semibold">Niveau d’absurdité : {profile.absurdity}/10</p>
          <p className="text-xs text-ink/60">Mis à jour après chaque session notée.</p>
        </div>
      )}

      <ChampAvecBadge titre="Ton" field="tone" profile={profile}>
        <input
          id="champ-tone"
          type="text"
          value={profile.tone}
          placeholder="ex. adore : absurde, blagues courtes"
          onChange={(e) => update(withManualOverride(profile, 'tone', e.target.value))}
          className="w-full rounded-xl border-2 border-ink/10 bg-white px-3 py-2 text-base"
        />
      </ChampAvecBadge>

      <ChampAvecBadge titre="Thèmes" field="themes" profile={profile}>
        <div className="flex flex-wrap gap-2">
          {profile.themes.map((t) => (
            <span
              key={t}
              className="flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-sm font-bold text-signature"
            >
              {t}
              <button
                type="button"
                aria-label={`Retirer le thème ${t}`}
                onClick={() => retirer('themes', t)}
                className="font-black text-white/80"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            id="champ-theme"
            type="text"
            value={themeInput}
            placeholder="un thème…"
            onChange={(e) => setThemeInput(e.target.value)}
            className="w-full rounded-xl border-2 border-ink/10 bg-white px-3 py-2 text-base"
          />
          <button
            type="button"
            onClick={() => ajouter('themes', themeInput, setThemeInput)}
            className="shrink-0 rounded-xl bg-ink px-4 py-2 text-sm font-black text-signature"
          >
            Ajouter
          </button>
        </div>
      </ChampAvecBadge>

      <ChampAvecBadge titre="Styles" field="styles" profile={profile}>
        <div className="flex flex-wrap gap-2">
          {profile.styles.map((s) => (
            <span
              key={s}
              className="flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-sm font-bold text-signature"
            >
              {s}
              <button
                type="button"
                aria-label={`Retirer le style ${s}`}
                onClick={() => retirer('styles', s)}
                className="font-black text-white/80"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            id="champ-style"
            type="text"
            value={styleInput}
            placeholder="un style…"
            onChange={(e) => setStyleInput(e.target.value)}
            className="w-full rounded-xl border-2 border-ink/10 bg-white px-3 py-2 text-base"
          />
          <button
            type="button"
            onClick={() => ajouter('styles', styleInput, setStyleInput)}
            className="shrink-0 rounded-xl bg-ink px-4 py-2 text-sm font-black text-signature"
          >
            Ajouter
          </button>
        </div>
      </ChampAvecBadge>

      <ChampAvecBadge titre="Absurdité" field="absurdity" profile={profile}>
        <div className="flex items-center gap-3">
          <input
            id="champ-absurdite"
            type="range"
            min={0}
            max={10}
            step={1}
            aria-label="Niveau d’absurdité"
            value={profile.absurdity}
            onChange={(e) =>
              update(withManualOverride(profile, 'absurdity', Number(e.target.value)))
            }
            className="w-full"
          />
          <span className="w-10 text-center text-lg font-black">{profile.absurdity}/10</span>
        </div>
      </ChampAvecBadge>

      <div className="flex flex-col gap-2">
        {confirmReset ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-ink p-4 text-signature">
            <p className="text-sm font-bold">
              Tout remettre à zéro et recalculer depuis tes sessions notées ?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmerReset}
                className="flex-1 rounded-xl bg-signature px-4 py-2 text-sm font-black text-ink"
              >
                Confirmer la réinitialisation
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-xl bg-white/20 px-4 py-2 text-sm font-bold text-signature"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rounded-2xl bg-white/70 px-4 py-3 text-base font-bold text-ink shadow active:scale-95"
          >
            Réinitialiser
          </button>
        )}
      </div>
    </section>
  )
}
