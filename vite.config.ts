import { defineConfig } from 'vite'
import { version } from './package.json'
const build = version + '-' + Date.now().toString(36)
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [
    {
      name: 'release-manifest',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build }) })
      },
      configureServer(server) {
        server.middlewares.use('/version.json', (_req, res) => res.end(JSON.stringify({ build })))
      },
    },
  ],
})
