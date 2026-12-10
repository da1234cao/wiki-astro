---
title: "Bad Projects vs. Healthy Projects"
date: "2026-12-02 21:04:13"
tags:
  - software
---
## Introduction

I joined a state-owned enterprise contractor this August and found a number of projects in poor shape.

## What makes a project deteriorate?

1. Heavy outsourcing and frequent staff turnover.
2. Missing documentation. Some projects never had requirements or design documents.
3. Chaotic source control:
   - Some contractors develop without repository access, then push everything as one commit when they leave.
   - There are many inconsistently named branches, old branches are never merged or removed, and the supposed main branch may not actually be the main one.
   - Unrelated projects share one repository and use different branches.
   - There are no releases or CI pipelines; sometimes the team must ask a former colleague for the build artifact.
4. The internal network is isolated from the public internet, and project documents, source control, and email are all inside it. In that environment, nobody wants to maintain documentation.
5. Bugs are patched over without taking the opportunity to improve the code.
6. Test environments are difficult to build or do not exist, which discourages iteration.
7. If everyone knows a project is bad but nobody maintains it, the project is effectively dead.

## What makes a project healthy?

Responsibility and management matter most.

For management:

1. Maintain requirements, design, development, deployment, and operations documentation.
2. Keep source control in good order. Start with a sound design, then iterate as real development teaches you more.
3. Use AI as part of the workflow: compare approaches before implementation, use AI to help implement, then ask it to review the changes before committing. Iterate until the result is good.
4. Choose dependable people who take responsibility for the code. A strong technical lead who also works well with people can raise the whole team's standard; people learn by example.

For responsibility:

1. Authority and responsibility should match.
2. If everyone is responsible, nobody is responsible.
3. Make the boundaries of responsibility clear.

## What makes code healthy?

1. Let AI draft code and have people review it. Keep the style consistent, modules clear, and names readable. Plan for observability and troubleshooting during development.
2. Avoid reinventing the wheel. Base designs on working examples instead of guesswork.
3. Use a reliable process and dependable people.
