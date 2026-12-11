import NavBar from './components/NavBar'
import Accueil from './screens/Accueil'
import Session from './screens/Session'
import Historique from './screens/Historique'
import Profil from './screens/Profil'
import Parametres from './screens/Parametres'
import { useHashRoute } from './router'

export default function App() {
  const [route, navigate] = useHashRoute()
  return (
    <div className="flex min-h-screen flex-col bg-signature text-ink">
      <main className="flex-1 pb-20">
        {route === 'accueil' && <Accueil onLancer={() => navigate('session')} />}
        {route === 'session' && <Session />}
        {route === 'historique' && <Historique />}
        {route === 'profil' && <Profil />}
        {route === 'parametres' && <Parametres />}
      </main>
      <NavBar route={route} onNavigate={navigate} />
    </div>
  )
}
