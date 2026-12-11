import type { Route } from '../router'

const ITEMS: { route: Route; label: string }[] = [
  { route: 'accueil', label: 'Accueil' },
  { route: 'session', label: 'Session' },
  { route: 'historique', label: 'Historique' },
  { route: 'profil', label: 'Profil' },
  { route: 'parametres', label: 'Paramètres' },
]

export default function NavBar({
  route,
  onNavigate,
}: {
  route: Route
  onNavigate: (r: Route) => void
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-ink text-white" aria-label="Navigation principale">
      <ul className="flex">
        {ITEMS.map((item) => (
          <li key={item.route} className="flex-1">
            <button
              type="button"
              aria-current={route === item.route ? 'page' : undefined}
              onClick={() => onNavigate(item.route)}
              className={`w-full py-3 text-xs font-semibold ${
                route === item.route ? 'text-signature' : 'text-white/70'
              }`}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
