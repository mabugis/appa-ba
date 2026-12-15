import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import blogMedia from './src/integrations/blog-media.mjs';

export default defineConfig({
  site: 'https://appa.ba',
  output: 'static',
  integrations: [blogMedia(), sitemap()],
});
