---
title: "Setting Up WordPress"
date: "2024-08-23 22:35:08"
tags:
  - software
---
# Prerequisites

Rent a server and register a domain.

# Install WordPress with a control panel

With BaoTa, first [install the panel](https://www.bt.cn/new/download.html), then follow the [WordPress deployment guide](https://www.bt.cn/bbs/thread-64368-1-1.html). If the database creation fails, see [this troubleshooting article](https://blog.csdn.net/aiains/article/details/139218173).

Choose a theme after WordPress is installed. I looked at several and settled on [Argon](https://argon-docs.solstice23.top/#/).

# Install WordPress with 1Panel

See this [1Panel app-store walkthrough](https://www.bilibili.com/video/BV1XfywYjELe/). 1Panel is quite clean and simple.

# Personalize WordPress

1. Configure the top navigation and personal sidebar using the [Argon menu guide](https://argon-docs.solstice23.top/#/menu) and [this sidebar icon guide](https://www.ljqwx.top/archives/1419).
2. Add an RSS link to the top navigation. The feed URL is `${YOUR_SERVER}/feed/`.
3. Add a table of contents to posts. I use the Easy Table of Contents plugin; see [a setup guide](https://blog.naibabiji.com/files/wordpress-contents.html).
4. Set a permalink for each post if you want a custom URL.
5. Create an archives page using the archives template; see [Argon's archive guide](https://argon-docs.solstice23.top/#/archives).
6. Add a guestbook or short-post page in the same way.
7. For analytics, install Google's Site Kit. Google Analytics is useful but does not cover all visits from China; Baidu Analytics is another option. The WPCode Lite plugin can insert tracking code.
8. For SEO, install Rank Math SEO to generate a sitemap and an IndexNow file. Submit the sitemap to Google Search Console and Bing Webmaster Tools. I could not submit it to Baidu; perhaps the site needs an ICP filing or a paid plan.
9. WordPress widgets are useful for adding sidebar content. I use a tag-cloud plugin and added site uptime to the footer with a small JavaScript snippet.
10. Learn the built-in Gutenberg editor before adding more plugins.
11. I considered adding a Creative Commons notice, but decided it was unnecessary.
12. I put the domain behind Cloudflare and use a 15-year certificate created there. See [a setup walkthrough](https://blog.csdn.net/dreamingsleeping/article/details/139745997).
13. My RSS feed did not work for some readers because they did not support IPv6. Adding an IPv4 address to the domain fixed it.

# Migrate a WordPress site

Try migrating the whole site early, when a failed attempt is cheap. There are many migration plugins; see [this overview](https://seahawkmedia.com/zh/wordpress/best-wordpress-migration-plugins/).

I first tried All-in-One WP Migration. Export worked, but the import progress bar stalled, a problem other users reported. I then tried [Duplicator](https://duplicator.com/knowledge-base-article-categories/quick-start/) and completed a migration after fixing a small database validation issue. A later 404 was caused by permalink settings; Duplicator's automatic backups require a paid upgrade.

I now use [UpdraftPlus](https://www.bilibili.com/video/BV16M4y1c7m9/), which has worked well for backup and restore.
