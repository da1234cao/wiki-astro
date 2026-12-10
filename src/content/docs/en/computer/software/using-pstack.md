---
title: "Using pstack"
date: "2025-07-09 19:18:23"
tags:
  - linux
---
# Introduction

Yesterday I saw a coworker use [`pstack(1)`](https://linux.die.net/man/1/pstack) to inspect a running program. It has a useful name, simple usage, and can help in specific situations. I tried it out.

# pstack

## Command overview

`pstack` is a symbolic link to `gstack`:

```text
root@localhost ~# whereis pstack
pstack: /usr/bin/pstack /usr/share/man/man1/pstack.1.gz
root@localhost ~# ls -alh /usr/bin/pstack
lrwxrwxrwx. 1 root root 6 Apr 24 04:31 /usr/bin/pstack -> gstack
```

`gstack` attaches to the specified active process and prints its stack. If the binary contains debug symbols, it also prints symbol information. Usage is simple:

```text
root@localhost ~# pstack
Usage: pstack <process-id>
```

Pass a process ID to print stack traces for all its threads. Pass a thread ID to print only that thread's stack.

## Example

I started `dpdk-testpmd` and found its process ID:

```sh
pidof dpdk-testpmd
55879
```

Then `pstack` quickly showed where the program was running. The output listed seven threads, including the telemetry thread blocked in `accept()`, DPDK workers waiting for commands in `read()`, the interrupt thread in `epoll_wait()`, and the main thread waiting for terminal input in `cmdline_read_char()`.

## Basic implementation

`gstack` is a shell script that invokes GDB to attach to the process and collect thread backtraces. With debug symbols, the trace includes function and source information. It is a convenient quick check; use GDB directly for deeper inspection.
