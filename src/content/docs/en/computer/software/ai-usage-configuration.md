---
title: "AI Tool Configuration Notes"
description: "Configuration notes for using AI tools."
tags:
  - software
date: 2026-08-16
---
## Introduction

Because of payment restrictions, Claude and ChatGPT are not directly available in China.

Their prices are also somewhat high, and my company does not provide an AI budget.

I usually use DeepSeek because it is inexpensive. Its price recently went up; the earlier price was so low that the increase seems reasonable.

This article is a memo of the configurations I use with AI tools. It may not be very useful, since I could simply ask an AI about them.

## Claude

### Claude CLI

```
sudo apt install npm

# If the Node version is too old, installing Claude may fail. Upgrade it first.
# Add the NodeSource repository (this installs Node 22 LTS).
# curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
# sudo apt install -y nodejs

npm install -g @anthropic-ai/claude-code
```

### Claude Desktop

Enable Developer Mode in Claude Desktop. By changing `base_url` and `api_key`, you can use DeepSeek directly.

There is no need to install cc switch.

## Codex

DeepSeek provides a one-click script for connecting to Codex: [Connect to Codex | DeepSeek API Docs](https://api-docs.deepseek.com/zh-cn/quick_start/agent_integrations/codex/).

## OpenCode

It works without network or payment restrictions. See [Getting started with OpenCode: installation and subscription notes](https://www.bilibili.com/video/BV1AhTx6YERy).
