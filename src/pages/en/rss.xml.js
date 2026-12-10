import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
	const docs = await getCollection('docs');

	const items = docs
		.filter(
			(entry) =>
				entry.id.startsWith('en/') &&
				entry.id !== 'en/index' &&
				!/(^|\/)index\.[^/]+$/.test(entry.filePath)
		)
		.map((entry) => {
			const slug = entry.id.slice(3);
			return {
				title: entry.data.title,
				description: entry.data.description,
				pubDate: entry.data.date,
				link: `/en/${slug}/`,
			};
		})
		.sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0));

	return rss({
		title: 'da1234cao',
		description: 'Personal knowledge base',
		site: context.site,
		items,
		customData: '<language>en</language>',
	});
}
