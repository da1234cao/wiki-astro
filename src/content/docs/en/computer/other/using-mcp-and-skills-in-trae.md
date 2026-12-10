---
title: "Using MCP and Skills in Trae"
date: "2026-03-12 20:35:48"
tags:
  - software
---
# Introduction

There are many LLMs now, including ChatGPT, Qwen, and Doubao-Seed. I use Google Search much less than before. AI editors such as Cursor and Trae are useful; Microsoft's VS Code changed the editor ecosystem. I am still learning these newer tools, so this is a short introduction to using MCP and skills in Trae.

# Agent, MCP, and skills

See [Hello-Agents](https://datawhalechina.github.io/hello-agents/#/) for more detail.

## What is an agent?

A [large language model](https://en.wikipedia.org/wiki/Large_language_model) can predict syntax and semantics in human language and answer from patterns learned during training. But suppose I ask, “Given today's weather, recommend some local attractions.” A language model cannot query today's weather by itself.

An agent is a program that connects an LLM to tools and coordinates a sequence of actions. It might tell the LLM that it can call `query_weather()` and `tourist_attractions_information()`. The LLM requests the weather tool; the agent executes it and returns “sunny, 16 degrees.” The LLM then asks for the attractions tool; the agent returns places such as the Forbidden City, the Great Wall, and the Summer Palace. With that context, the LLM can recommend an attraction. In short, an agent can plan toward a goal, call tools, and perform a series of actions to complete a task.

## What is MCP?

For more detail, see [Chapter 10: Agent Communication Protocols](https://datawhalechina.github.io/hello-agents/#/./chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE).

> MCP (Model Context Protocol) standardizes communication between agents and tools. It provides a common interface for agents to access external services without a custom adapter for every service, much like TCP/IP lets different devices communicate over the internet.

In everyday use, “MCP” often refers to an MCP server: an external service an agent can interact with.

## What are skills?

See the [Hello-Agents guide to Agent Skills](https://github.com/datawhalechina/hello-agents/blob/main/Extra-Chapter/Extra05-AgentSkills%E8%A7%A3%E8%AF%BB.md).

> Agent Skills package procedural knowledge in a standard format. If MCP gives an agent “hands” for using tools, a skill is the manual or standard operating procedure that teaches the agent how to use them correctly.

Connectivity and capability are separate concerns. MCP provides standardized access to external data and tools; skills provide domain knowledge about combining those tools for a particular task. MCP is like a USB interface or driver, while a skill is like an application that explains how to use the connected device. A printer driver alone does not teach you how to set margins or print double-sided in a word processor.

# Use MCP and skills in Trae

See the [Trae documentation](https://docs.trae.cn/ide/what-is-trae?_lang=zh).

## MCP servers

Add an MCP server when you need one; the process is similar to installing a plugin. For example, when reading code in Trae, an MCP server can add official PDF documentation to the agent's context.

![](../../../assets/2026-03-12-1.png)

## Skills

For example, suppose you want to use Google's general-purpose [Gemini CLI code-reviewer skill](https://github.com/google-gemini/gemini-cli/blob/main/.gemini/skills/code-reviewer/SKILL.md) in Trae CN. To make it available globally, install it in your home directory:

```sh
root@localhost ~/.trae-cn# pwd
/root/.trae-cn
root@localhost ~/.trae-cn# mkdir -p skills/code-reviewer
root@localhost ~/.trae-cn# cd skills/code-reviewer/
```

![](../../../assets/2026-03-12-2.png)

I develop through Remote SSH. To use a skill globally in that setup, put it in the remote home directory. Uploading it through the interface below does not work in Remote SSH mode:

![](../../../assets/2026-03-12-3.png)
