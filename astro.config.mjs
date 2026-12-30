import { defineConfig } from 'astro/config';
import { localWriting } from './src/dev/integration.ts';

export default defineConfig({
  output: 'static',
  trailingSlash: 'ignore',
  redirects: {
    '/prologue': '/',
    '/internet/局部负熵岛理论': '/internet/熵减生活论',
    '/internet/熵账理论': '/internet/熵减生活论',
    '/internet/观测者理论': '/internet/注意力主权论',
    '/internet/雅思英语理论': '/internet/多语言理论',
    '/internet/低欲望高能量论': '/internet/极简消费理论',
  },
  devToolbar: { enabled: false },
  integrations: [localWriting()],
});
