---
title: "Activating a Python Virtual Environment in fish"
date: "2026-03-01 11:11:23"
tags: []
---
# Introduction

## The problem and the fix

This morning I wanted to write a Python program. Since I needed to install packages with `pip`, I created and activated a Python virtual environment:

```
[root@rocky-02 using-ai]# fish
Welcome to fish, the friendly interactive shell
Type help for instructions on how to use fish
root@rocky-02 ~/w/s/using-ai (laboratory)# python3 -m venv venv

root@rocky-02 ~/w/s/using-ai (laboratory)# source venv/bin/activate
venv/bin/activate (line 40): Unsupported use of '='. In fish, please use 'set VIRTUAL_ENV /root/work/self/using-ai/venv'.
from sourcing file venv/bin/activate
source: Error while reading file 'venv/bin/activate'
```

I pasted the error into an AI assistant. The `venv/bin/activate` file is a Bash script, so it cannot be sourced by fish. Python provides a fish-specific script:

```
root@rocky-02 ~/w/s/using-ai (laboratory)# source venv/bin/activate.fish
(venv) root@rocky-02 ~/w/s/using-ai (laboratory)#
```

That solved the problem, but I wondered what `activate.fish` and `source` actually do.

## What the activation script does

`activate.fish` activates a Python virtual environment in fish. It changes environment variables and the shell prompt so commands use the environment.

Running `fish venv/bin/activate.fish` does not work. That starts a child fish process, so the environment changes happen in the child and disappear when it exits. A child process cannot change its parent's environment. See this explanation of [attacks through environment variables](https://blog.csdn.net/sinat_38816924/article/details/105354621).

Why does `source` work?

## `source` is a shell builtin

`source` is not a standalone executable; it is a builtin that reads and runs commands in the current shell process, as if they had been typed at the prompt.

```
root@rocky-02 ~/w/s/using-ai (laboratory)# whereis source
source: /usr/share/man/man1/source.1.gz
```

Think of it this way: from the ground we see the sky above and the earth below, but from space the earth appears to float. In a shell, each command string is input to the shell process. When it parses `source`, it calls the corresponding function without creating a new process. The fish implementation is in [`source.rs`](https://github.com/fish-shell/fish-shell/blob/master/src/builtins/source.rs).

## Interactive command-line programs

Builtin commands resemble commands in interactive tools such as [the VPP CLI](https://s3-docs.fd.io/vpp/26.02/cli-reference/gettingstarted/index.html) and [DPDK's command-line library](https://doc.dpdk.org/guides/prog_guide/cmdline.html). Their implementations may be clever, but I find them hard to follow.

I would prefer an architecture with a CLI, RPC, and separate processes. A project should not have to maintain its own CLI; use an existing one to call the relevant process over RPC.
