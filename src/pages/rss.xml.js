import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
	const docs = await getCollection('docs');

	const items = docs
		.filter(
			(entry) =>
				!entry.id.startsWith('en/') &&
				entry.id !== 'index' &&
				!/(^|\/)index\.[^/]+$/.test(entry.filePath)
		)
		.map((entry) => ({
			title: entry.data.title,
			description: entry.data.description,
			pubDate: entry.data.date,
			link: `/${entry.id}/`,
		}))
		.sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0));

	return rss({
		title: 'da1234cao',
		description: '个人知识库',
		site: context.site,
		items,
		customData: '<language>zh-CN</language>',
	});
}
