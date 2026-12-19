// Run with node polish.mjs. Fixtures exist only in this development server.
import { createServer } from 'vite'
const controls =
  '<nav aria-label="Test data" style="position:fixed;z-index:2147483647;bottom:max(8px,env(safe-area-inset-bottom));left:8px;background:white;color:black;border:1px solid #999;border-radius:8px;font:14px system-ui;padding:8px"><a style="color:#143b86" href="?data=demo">Demo data</a> / <a style="color:#143b86" href="?data=worst#/09-1-review">Worst case</a></nav>'
const fixtures = {
  'Boulangerie Laval inc.': 'Coopérative des boulangeries artisanales de Saint-Jean-sur-Richelieu inc.',
  Tremblay: 'Gagnon-Tremblay',
  'marie@boulangerielaval.ca': 'marie.claire.gagnon-tremblay@boulangerie.example',
}
const server = await createServer({
  plugins: [
    {
      name: 'polish-fixtures',
      enforce: 'pre',
      transform(source, id) {
        if (id.endsWith('/src/devtools/PrototypeBadge.tsx'))
          return (
            `
        import { RuntimeLoader } from '@rive-app/webgl2'
        import wasm from '@rive-app/webgl2/rive.wasm?url'
        import fallback from '@rive-app/webgl2/rive_fallback.wasm?url'
        RuntimeLoader.setWasmUrl(wasm)
        RuntimeLoader.setWasmFallbackUrl(fallback)
      ` + source
          )
        if (id.endsWith('/src/main.tsx'))
          return (
            source +
            '\nif (typeof document !== "undefined" && !document.querySelector("nav[data-fixtures]")) document.body.insertAdjacentHTML("beforeend", ' +
            JSON.stringify(controls.replace('<nav ', '<nav data-fixtures ')) +
            ');'
          )
        if (!id.endsWith('/src/state/AppState.tsx')) return
        // Separate the two sessions so returning to demo data restores its exact state.
        source = source.replace(
          "export const STATE_KEY = 'dco-demo-state-v7'",
          "export const STATE_KEY = 'polish-' + (new URLSearchParams(location.search).get('data') === 'worst' ? 'worst' : 'demo')",
        ).replace(
          'useReducer(appReducer, freshState(), loadState)',
          "useReducer(appReducer, new URLSearchParams(location.search).get('data') === 'worst' ? createDemoPreset('ready') : freshState(), loadState)",
        )
        for (const [demo, worst] of Object.entries(fixtures)) {
          const test =
            "typeof window !== 'undefined' && new URLSearchParams(location.search).get('data') === 'worst'"
          const expression = `(${test} ? ${JSON.stringify(worst)} : ${JSON.stringify(demo)})`
          const previous = source
          source = source.replaceAll("'" + demo + "'", expression)
          if (source === previous) throw new Error('Missing polish fixture in ' + id + ': ' + demo)
        }
        return source
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url.startsWith('/api/')) return res.writeHead(404).end()
          next()
        })
      },
    },
  ],
  server: { host: '0.0.0.0', port: 5727, strictPort: true, allowedHosts: ['k12.tail7b253f.ts.net'] },
})
await server.listen()
server.printUrls()
