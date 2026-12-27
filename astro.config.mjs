// @ts-check
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://png-to-svg.online',
	integrations: [sitemap()],
	build: { inlineStylesheets: 'always' },
	vite: { worker: { format: 'es' } },
});
