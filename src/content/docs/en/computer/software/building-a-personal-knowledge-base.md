---
title: "Building a Personal Knowledge Base"
description: "Building a public personal knowledge base with Quartz."
tags:
  - software
date: 2026-07-25
---
## Introduction

I have written blog posts for years. I started on CSDN, but the site gradually became less open: if I am not logged in, some of my old posts now require VIP access, even though I never set that restriction.

I later hosted a WordPress blog, first managing it with BaoTa and then 1Panel, with Cloudflare in front. That worked reasonably well until AI tools arrived. Yuque did not fit a workflow where I wanted AI to generate content directly. I moved to Obsidian and used a plugin to publish to WordPress, but still had to adjust each post in the WordPress admin panel. I wanted something more direct.

Wiki.js had a good idea: edit locally, push to Git, and let Wiki.js render the repository; edits in the web interface are committed back to Git. However, it did not automatically create child-page indexes, had no RSS feed, and did not look quite right.

I tried Quartz, which renders Markdown files from Git. It works well for me. Most importantly, the source code and published content live in the same repository, so I can ask AI to change anything I want.

## Using Quartz

See the [Quartz 5 documentation](https://quartz.jzhao.xyz/) and its guides for [installation](https://quartz.jzhao.xyz/getting-started/installation), [authoring content](https://quartz.jzhao.xyz/getting-started/authoring-content), [hosting](https://quartz.jzhao.xyz/hosting#cloudflare-pages), and [configuration](https://quartz.jzhao.xyz/configuration).

### Install and preview

Clone the official starter, install dependencies, initialize the site, and preview it locally:

```sh
npm i
npx quartz create
npx quartz build --serve
```

Write pages under `/content`. I deployed the site to Cloudflare; the process was quick.

### Configuration notes

- Change `pageTitle`, set the locale to `zh-CN`, and set `baseUrl` to your domain.
- Enable comments by configuring the Giscus plugin.
- Enable site analytics; I used Google Analytics.
- By default, the filename is part of the URL. URLs cannot be customized, but English filenames avoid encoding issues.
- RSS is available at `https://${baseUrl}/index.xml`. In the `content-index` plugin, set `includeEmptyFiles: false`; otherwise tag pages can take up slots ahead of recent posts and push them out of the first ten entries.
- A sitemap is generated at `https://${baseUrl}/sitemap.xml`.
- I could not verify Google Search Console with DNS, so I put the supplied `googleXXXX.html` file directly under `content/`.
- Customize heading colors in `quartz/styles/custom.scss`.
