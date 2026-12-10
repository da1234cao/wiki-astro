---
title: "Notes on VPP Barriers"
date: "2025-11-10 20:28:41"
tags:
  - network
---
# Introduction

VPP has a control-plane thread (`vpp_main`) and data-plane threads (`vpp_wk`):

```text
root@localhost ~/w/3/vpp-upstream (master)# pidof vpp
2284230
root@localhost ~/w/3/vpp-upstream (master)# pidstat -t -p 2284230
Linux 5.14.0-570.42.2.el9_6.x86_64 (localhost.localdomain) 11/10/25 _x86_64_ (8 CPU)

UID      TGID       TID    %usr %system %guest %wait %CPU CPU Command
  0   2284230         -    0.00    0.00    0.00   0.00 0.00   1 vpp_main
  0         -   2284230    0.00    0.00    0.00   0.00 0.00   1 |__vpp_main
  0         -   2284440    0.00    0.00    0.00   0.00 0.00   1 |__dpdk-intr
  0         -   2284447    0.00    0.00    0.00   0.00 0.00   2 |__vpp_wk_0
  0         -   2284448    0.00    0.00    0.00   0.00 0.00   3 |__vpp_wk_1
```

The control and data planes may access the same memory. In a high-speed networking program, RCU seems like one of the few ways to manage shared state (it is suited to read-heavy, write-light workloads). How to handle write-heavy state is less obvious. RCU also complicates the code and protects shared resources through pointers.

VPP lets the control plane manipulate shared memory through its CLI and API. It can optionally pause every `vpp_wk` thread while doing so, then let the data plane resume. I recently wondered whether adding a node to a feature arc through the CLI is safe. It is: VPP pauses workers at a graph boundary, not at an individual node.

# How the VPP barrier works

In a `VLIB_CLI_COMMAND`, the `is_mp_safe` field determines whether an RPC runs as a multiprocess-safe operation. I usually set it to `0`, which pauses all VPP worker threads during the operation. The question is whether VPP pauses after a node or after one graph traversal. The answer is that all data-plane threads stop after completing one graph traversal.

```text
# Control-plane functions to pause and resume all VPP workers.
vlib_worker_thread_barrier_sync
vlib_worker_thread_barrier_release

# The control thread sets vlib_worker_threads->wait_at_barrier.
# At the start of each graph traversal, VPP checks the flag:
vlib_main_or_worker_loop() -> vlib_worker_thread_barrier_check()
```

VPP's barrier works differently from `pthread_barrier_wait`:

- The VPP control thread pauses every data-plane thread, waits for them to stop, modifies shared memory, then resumes them.
- `pthread_barrier_wait` blocks threads until all of them have arrived, then lets them continue together.

So VPP appears to need its own mechanism; glibc does not provide a directly equivalent function.
