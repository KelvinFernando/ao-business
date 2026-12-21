import { Loading } from 'solid-js'
import { useEffect } from './runtime'
import { HashRouter, Navigate, useLocation } from './runtime'
import { GlassControl } from './devtools/GlassControl'
import { screenById, screenRedirects } from './flow/registry'
import { sectionForScreen } from './flow/sections'
import { ScreenRenderer } from './screens/ScreenRenderer'
import { Shell } from './shell/Shell'
import { OverlayHost } from '@ui-sdk/solid/overlays'
import { Toasts } from './components/toaster'
import { AppStateProvider, isDemoPreset, isSectionAvailable, useApp } from './state/AppState'
import './styles/base.css'
import './styles/dialog.css'
import './styles/merge-entry.css'
import './styles/merge-business.css'
import './styles/merge-identity.css'
import './styles/merge-review.css'
function Prototype() {
  const location = useLocation()
  const _App = useApp()
  const { setStartingPackage, applyPreset } = _App
  const id = location.pathname.replace(/^\//, '')
  const screen = screenById[id] ?? screenById['02-0-start']
  const section = sectionForScreen(id)
  const prototypeJump = location.state?.prototypeJump === true
  useEffect(
    () => {
      const pkg = new URLSearchParams(location.search).get('package')
      if (pkg === 'digital' || pkg === 'hybrid' || pkg === 'premium') setStartingPackage(pkg)
    },
    () => [location.search, setStartingPackage],
  )
  useEffect(
    () => {
      const variant = new URLSearchParams(location.search).get('v') ?? ''
      if (id === '01-0-overview' && isDemoPreset(variant)) applyPreset(variant)
    },
    () => [applyPreset, id, location.search],
  )
  if (screenRedirects[id]) return <Navigate to={`/${screenRedirects[id]}`} replace state={location.state} />
  if (!screenById[id]) return <Navigate to="/02-0-start?v=default" replace />
  if (
    section &&
    section !== 'before' &&
    section !== 'review' &&
    !prototypeJump &&
    !isSectionAvailable(_App.state, section)
  )
    return <Navigate to="/01-0-overview" replace />
  return (
    <>
      <Shell screen={screen}>
        <Loading>
          <ScreenRenderer screen={screen} />
        </Loading>
      </Shell>
      <GlassControl screen={screen} />
      <Toasts />
      <OverlayHost />
    </>
  )
}
export default function App() {
  return (
    <AppStateProvider>
      <HashRouter>
        <Prototype />
      </HashRouter>
    </AppStateProvider>
  )
}
