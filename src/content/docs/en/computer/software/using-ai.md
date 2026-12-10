---
title: "Using AI Tools"
description: "Useful MCP servers and skills."
tags:
  - software
date: 2026-08-22
---
## Prerequisites

- Install Python and configure pip to use a nearby package index.
- Install Node.js, npm, and npx.

## MarkItDown

[Microsoft MarkItDown](https://github.com/microsoft/markitdown) converts files and office documents to Markdown.

When inheriting a project, its documents may be scattered across DOC, DOCX, PDF, and Excel files. Having any documentation at all is already good. Use AI to convert the files to Markdown, keep the code and converted documents together, then ask the AI questions about the project. This MCP server converts many document formats to Markdown.

## ssh-mcp

- [tufantunc/ssh-mcp](https://github.com/tufantunc/ssh-mcp)
- [classfang/ssh-mcp-server](https://github.com/classfang/ssh-mcp-server)

Some projects combine software and hardware. Code may move between companies without good Git management, and the local source may not match what is running on the device. In that case, AI needs to inspect local code and connect to the remote machine to compare them. These MCP servers let an AI connect over SSH and carry out tasks described in natural language.

## wenyan-mcp

[wenyan-mcp](https://github.com/caol64/wenyan-mcp) lets AI format Markdown posts and publish them to a WeChat Official Account.

I sometimes wonder whether I will need to change careers someday, so perhaps I should plan a backup. Trying a public account has a low cost. AI can write the content and publish it automatically.
