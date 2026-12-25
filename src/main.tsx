import './agent'
import { render } from '@solidjs/web'
import App from './App'
render(() => <App />, document.getElementById('root')!)

/* Every later section shares the form fields. Fetching them at the first press or key means opening a section
   waits only for its own screens, and the first view stays small. Pointer moves do not count: browsers send one on load. */
const warm = () => void Promise.all([import('./components/fields'), import('./components/uploads')]).catch(() => {})
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, warm, { once: true, passive: true })
