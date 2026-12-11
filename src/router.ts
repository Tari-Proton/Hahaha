import { useCallback, useEffect, useState } from 'react'

export type Route = 'accueil' | 'session' | 'notation' | 'historique' | 'profil' | 'parametres'

export const ROUTES: Route[] = ['accueil', 'session', 'notation', 'historique', 'profil', 'parametres']

export function routeFromHash(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split('?')[0]
  return (ROUTES as string[]).includes(name) ? (name as Route) : 'accueil'
}

export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => routeFromHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const navigate = useCallback((r: Route) => {
    window.location.hash = `#/${r}`
  }, [])
  return [route, navigate]
}
