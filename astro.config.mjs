// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import { slug } from 'github-slugger';
import { readdirSync } from 'node:fs';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const englishDocsRoot = resolve(projectRoot, 'src/content/docs/en');

function getEnglishPagePaths(directory = englishDocsRoot) {
	try {
		return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
			const filePath = resolve(directory, entry.name);
			if (entry.isDirectory()) return getEnglishPagePaths(filePath);
			if (!['.md', '.mdx'].includes(extname(entry.name))) return [];

			const slugPath = relative(englishDocsRoot, filePath)
				.split(sep)
				.join('/')
				.replace(/\.(md|mdx)$/, '')
				.replace(/(^|\/)index$/, '');
			const route = slugPath.split('/').filter(Boolean).map((segment) => slug(segment)).join('/');
			return [`/en/${route ? `${route}/` : ''}`];
		});
	} catch {
		return [];
	}
}

const englishPagePaths = new Set(getEnglishPagePaths());

function includeInSitemap(page) {
	const pathname = new URL(page).pathname;
	if (pathname !== '/en/' && !pathname.startsWith('/en/')) return true;
	return englishPagePaths.has(pathname);
}

// https://astro.build/config
export default defineConfig({
	site: 'https://wiki.da1234cao.space',
	integrations: [
		sitemap({
			filter: includeInSitemap,
			i18n: {
				defaultLocale: 'root',
				locales: { root: 'zh-CN', en: 'en' },
			},
		}),
		starlight({
			title: 'da1234cao',
			defaultLocale: 'root',
			locales: {
				root: {
					label: '简体中文',
					lang: 'zh-CN',
				},
				en: {
					label: 'English',
					lang: 'en',
				},
			},
			components: {
				Head: './src/components/overrides/Head.astro',
				Sidebar: './src/components/overrides/Sidebar.astro',
				Footer: './src/components/overrides/Footer.astro',
				PageTitle: './src/components/overrides/PageTitle.astro',
				SocialIcons: './src/components/overrides/SocialIcons.astro',
			},
			social: [{ icon: 'rss', label: 'RSS', href: '/rss.xml' }],
			head: [
				{
					tag: 'script',
					attrs: { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=G-HGP7XGDFZ7' },
				},
				{
					tag: 'script',
					content:
						"window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('js', new Date());\ngtag('config', 'G-HGP7XGDFZ7');",
				},
			],
			sidebar: [
				{ label: '计算机', translations: { en: 'Computer' }, items: [{ autogenerate: { directory: 'computer' } }] },
				{ label: '健康', translations: { en: 'Health' }, items: [{ autogenerate: { directory: 'health' } }] },
				{ label: '生活', translations: { en: 'Life' }, items: [{ autogenerate: { directory: 'life' } }] },
				{
					label: '理财指北',
					translations: { en: 'Personal Finance' },
					items: [{ autogenerate: { directory: 'personal-finance-guide' } }],
				},
				{ label: '读书', translations: { en: 'Reading' }, items: [{ autogenerate: { directory: 'reading' } }] },
				{ label: '说说', translations: { en: 'Short Posts' }, items: [{ autogenerate: { directory: 'short-posts' } }] },
				{ label: '评论', translations: { en: 'Commentary' }, items: [{ autogenerate: { directory: 'commentary' } }] },
			],
		}),
	],
});
