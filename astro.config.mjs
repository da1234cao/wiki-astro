// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
	site: 'https://wiki.da1234cao.space',
	integrations: [
		starlight({
			title: 'da1234cao',
			components: {
				Sidebar: './src/components/overrides/Sidebar.astro',
			},
			sidebar: [
				{ label: '计算机', items: [{ autogenerate: { directory: 'computer' } }] },
				{ label: '健康', items: [{ autogenerate: { directory: 'health' } }] },
				{ label: '生活', items: [{ autogenerate: { directory: 'life' } }] },
				{ label: '理财指北', items: [{ autogenerate: { directory: 'personal-finance-guide' } }] },
				{ label: '读书', items: [{ autogenerate: { directory: 'reading' } }] },
				{ label: '说说', items: [{ autogenerate: { directory: 'short-posts' } }] },
				{ label: '评论', items: [{ autogenerate: { directory: 'commentary' } }] },
			],
		}),
	],
});
