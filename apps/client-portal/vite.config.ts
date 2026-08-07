import path from 'node:path';
import checker from 'vite-plugin-checker';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';

// ----------------------------------------------------------------------

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());

  const PORT = Number(env.VITE_PORT) || 3000;

  return {
    plugins: [
      react(),

      // Custom health endpoint
      {
        name: 'health-endpoint',
        configureServer(server) {
          server.middlewares.use('/health', (req, res) => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/plain');
            res.end('OK');
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use('/health', (req, res) => {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/plain');
            res.end('OK');
          });
        },
      },

      checker({
        typescript: true,
        eslint: {
          useFlatConfig: true,
          lintCommand: 'eslint "./src/**/*.{js,jsx,ts,tsx}"',
          dev: { logLevel: ['error'] },
        },
        overlay: {
          position: 'tl',
          initialIsOpen: false,
        },
      }),
    ],

    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      ui: true,
    },

    resolve: {
      alias: [
        {
          find: /^~(.+)/,
          replacement: path.resolve(process.cwd(), 'node_modules/$1'),
        },
        {
          find: /^src(.+)/,
          replacement: path.resolve(process.cwd(), 'src/$1'),
        },
      ],
    },

    server: {
      port: PORT,
      host: '0.0.0.0',
      allowedHosts: ['localhost', '127.0.0.1', 'app.greenroom-dev.tabletoplabs.studio'],
    },
    preview: {
      port: PORT,
      host: '0.0.0.0',
      allowedHosts: ['localhost', '127.0.0.1', 'app.greenroom-dev.tabletoplabs.studio'],
    },
  };
});
