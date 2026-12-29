import { defineConfig } from 'astro/config';
import { localWriting } from './src/dev/integration.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'ignore',
  redirects: {
    '/prologue': '/',
  },
  devToolbar: { enabled: false },
  integrations: [localWriting()],
});
