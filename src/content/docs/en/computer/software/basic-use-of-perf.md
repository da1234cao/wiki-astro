---
title: "A Basic Introduction to perf"
date: "2025-03-13 19:02:00"
tags:
  - linux
---
# What is perf?

[`perf`](https://perfwiki.github.io/main/) is a useful Linux performance-analysis tool, though its command line can be complex. Often, you only need a few common operations for a particular task. This article shows how to find hot code.

# Preparation

Install perf:

```sh
dnf install perf
```

To profile a process, find its PID and thread IDs:

```sh
# Find the process ID.
ps -aux | grep vpp
pidof vpp
740280

# List its threads.
ps -T -p 740280
 740280  740280 ?        00:00:02 vpp_main
 740280  740463 ?        00:00:44 vpp_wk_0
 740280  740464 ?        00:00:44 vpp_wk_1
```

# Use `perf top`

`perf top` displays live performance data. It can target a CPU, process, or thread:

```sh
perf top -h
perf top -p 740280
```

![](../../../assets/2025-03-13-1.png)

Press `?` in the interface to view help. The feature I use most is `/` to search for a symbol.

![](../../../assets/2025-03-13-2.png)

Sometimes a low-level function such as `__vec_len` uses a lot of CPU because many higher-level functions call it. To see CPU usage across the call stack, add call-graph data:

```sh
perf top -p 740280 --call-graph dwarf
```

![](../../../assets/2025-03-13-3.png)

# Generate a flame graph

`perf top` is useful for live inspection. To share a profile, generate a flame graph. The following approaches are similar; method 2 is simpler.

## Method 1

```sh
# dnf install perf
perf record -p 740280 -e cpu-clock --call-graph dwarf

# Clone Brendan Gregg's FlameGraph tools, then:
perf script | ./FlameGraph/stackcollapse-perf.pl | ./FlameGraph/flamegraph.pl > perf.svg
```

## Method 2

See Red Hat's [getting started with flame graphs](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/monitoring_and_managing_system_status_and_performance/getting-started-with-flamegraphs_monitoring-and-managing-system-status-and-performance#getting-started-with-flamegraphs_monitoring-and-managing-system-status-and-performance):

```sh
dnf install js-d3-flame-graph
perf script flamegraph -p 740280 sleep 10
```

![](../../../assets/2025-03-13-4.png)

# Use perf in VMware

If perf fails or cannot collect data in a VM, see [a perf error in VMware](/en/computer/software/vmware-perf-error/).

# Other tools

## Inspect per-CPU usage with `top`

`perf` does not always show whether each CPU is busy. For a process with many threads pinned to different CPUs, `top` can reveal an imbalance. `htop` is another option, but I find thread names harder to inspect there.

While `top` is running:

- Press `f` to choose fields. Use the arrow keys to select one, `s` to sort by it, and `d` or Space to toggle its visibility; press `q` to return.
- Press `H` to show thread names.
- Press `1` to show each CPU.

The `id` value is idle time. For example:

```text
%Cpu0  :  0.0 us,  0.3 sy,  0.0 ni, 99.3 id,  0.0 wa,  0.3 hi,  0.0 si,  0.0 st
%Cpu1  :  1.7 us,  0.3 sy,  0.0 ni, 97.3 id,  0.0 wa,  0.3 hi,  0.3 si,  0.0 st
%Cpu2  : 99.2 us,  0.0 sy,  0.0 ni,  0.0 id,  0.0 wa,  0.8 hi,  0.0 si,  0.0 st
%Cpu3  : 98.3 us,  0.4 sy,  0.0 ni,  0.0 id,  0.0 wa,  0.8 hi,  0.4 si,  0.0 st
```

To inspect per-thread CPU use and CPU affinity, use `ps`:

```sh
ps -mo pid,tid,%cpu,psr -p <PID>

ps -T -p 778143
    PID    SPID TTY          TIME CMD
 778143  778143 ?        00:00:58 vpp_main
 778143  778195 ?        00:00:00 dpdk-intr
 778143  778321 ?        00:36:14 vpp_wk_0
 778143  778322 ?        00:36:13 vpp_wk_1

root@localhost ~/w/3rd# ps -mo pid,tid,%cpu,psr -p 778143
    PID     TID %CPU PSR
 778143       -  200   -
      -  778143  2.6   1
      -  778195  0.0   1
      -  778321 99.2   2
      -  778322 99.1   3
```

Pay attention to thread-affinity inheritance so you do not pin multiple threads to the same CPU accidentally.
