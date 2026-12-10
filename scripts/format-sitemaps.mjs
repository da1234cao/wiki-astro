import { readdir, readFile, writeFile } from 'node:fs/promises';

const outputDirectory = new URL('../dist/', import.meta.url);
const files = (await readdir(outputDirectory)).filter((file) => /^sitemap.*\.xml$/.test(file));

for (const file of files) {
	const path = new URL(file, outputDirectory);
	const xml = await readFile(path, 'utf8');
	const tokens = xml.match(/<[^>]+>|[^<]+/g) ?? [];
	const lines = [];
	let depth = 0;

	for (let index = 0; index < tokens.length; index += 1) {
		const token = tokens[index].trim();
		if (!token) continue;

		if (token.startsWith('<?') || token.startsWith('<!--') || token.startsWith('<!')) {
			lines.push(`${'\t'.repeat(depth)}${token}`);
			continue;
		}

		if (token.startsWith('</')) {
			depth -= 1;
			lines.push(`${'\t'.repeat(depth)}${token}`);
			continue;
		}

		if (token.endsWith('/>')) {
			lines.push(`${'\t'.repeat(depth)}${token}`);
			continue;
		}

		const text = tokens[index + 1]?.trim();
		const closingTag = tokens[index + 2]?.trim();
		const tagName = /^<([^\s/>]+)/.exec(token)?.[1];
		if (text && closingTag === `</${tagName}>`) {
			lines.push(`${'\t'.repeat(depth)}${token}${text}${closingTag}`);
			index += 2;
			continue;
		}

		lines.push(`${'\t'.repeat(depth)}${token}`);
		depth += 1;
	}

	await writeFile(path, `${lines.join('\n')}\n`);
}
