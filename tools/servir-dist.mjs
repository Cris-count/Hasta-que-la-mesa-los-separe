// Sirve la compilación local de Angular y reenvía /api al JAR de la misma máquina.
import { access } from 'node:fs/promises';
import { preview } from 'vite';

const [webPort = '4200', apiPort = '8080'] = process.argv.slice(2);
const api = 'http://127.0.0.1:' + Number(apiPort);
await access('dist/hasta-que-la-mesa/browser/index.html');
const server = await preview({
  configFile: false,
  build: { outDir: 'dist/hasta-que-la-mesa/browser' },
  preview: {
    host: '127.0.0.1',
    port: Number(webPort),
    strictPort: true,
    proxy: { '/api': { target: api, changeOrigin: true, headers: { origin: api } } },
  },
});
server.printUrls();
