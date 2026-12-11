import { useEffect, useState } from 'react'
import NavBar from './components/NavBar'
import Accueil from './screens/Accueil'
import Session from './screens/Session'
import Notation from './screens/Notation'
import Historique from './screens/Historique'
import Profil from './screens/Profil'
import Parametres from './screens/Parametres'
import { useHashRoute } from './router'
import { loadProfile, refreshProfile, saveProfile } from './profile/profile'
import { saveSession } from './session/storage'
import type { PendingSession } from './session/useSessionEngine'

export default function App() {
  const [route, navigate] = useHashRoute()
  const [pending, setPending] = useState<PendingSession | null>(null)
  useEffect(() => {
    if (route === 'notation' && !pending) navigate('accueil')
  }, [route, pending, navigate])
  return (
    <div className="flex min-h-screen flex-col bg-signature text-ink">
      <main className="flex-1 pb-20">
        {route === 'accueil' && <Accueil onLancer={() => navigate('session')} />}
        {route === 'session' && (
          <Session
            onFinish={(p) => {
              setPending(p)
              navigate('notation')
            }}
            onSwitchToDemo={() => {}}
          />
        )}
        {route === 'notation' && pending && (
          <Notation
            onValidate={(rating) => {
              const sessions = saveSession({ ...pending, rating })
              saveProfile(refreshProfile(sessions, loadProfile()))
              setPending(null)
              navigate('accueil')
            }}
          />
        )}
        {route === 'historique' && <Historique />}
        {route === 'profil' && <Profil />}
        {route === 'parametres' && <Parametres />}
      </main>
      <NavBar route={route} onNavigate={navigate} />
    </div>
  )
}
