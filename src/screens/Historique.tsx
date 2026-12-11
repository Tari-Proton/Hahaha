import { loadSessions } from '../session/storage'
import {
  averageRating,
  bestRating,
  formatNote,
  formatSessionDate,
  sessionVeines,
} from '../stats/stats'

export default function Historique() {
  const sessions = loadSessions()
  const average = averageRating(sessions)
  const best = bestRating(sessions)
  return (
    <section className="flex flex-col gap-4 p-6">
      <h1 className="text-3xl font-black">Historique</h1>
      {sessions.length === 0 ? (
        <p className="rounded-2xl bg-white/70 p-4 text-center text-lg font-semibold">
          Aucune session pour l’instant… Même les meilleures séries commencent par un
          épisode pilote. Ta première dose de rire t’attend ! 🎬
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {average !== null && (
              <p className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-signature">
                Moyenne générale : {formatNote(average)}/10
              </p>
            )}
            <p className="rounded-full bg-white/70 px-4 py-2 text-sm font-bold">
              {sessions.length} {sessions.length > 1 ? 'sessions' : 'session'}
            </p>
            {best !== null && (
              <p className="rounded-full bg-white/70 px-4 py-2 text-sm font-bold">
                Meilleure note : {best}/10
              </p>
            )}
          </div>
          <ul className="flex flex-col gap-3">
            {sessions.map((session) => {
              const veines = sessionVeines(session)
              return (
                <li
                  key={session.id}
                  className="rounded-2xl bg-white/70 p-4 shadow"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold capitalize">
                      {formatSessionDate(session.dateISO)}
                    </p>
                    <p className="rounded-full bg-ink px-3 py-1 text-sm font-black text-signature">
                      {session.rating}/10
                    </p>
                  </div>
                  {veines.length > 0 && (
                    <p className="mt-2 text-sm text-ink/80">
                      Veines jouées : {veines.join(', ')}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
