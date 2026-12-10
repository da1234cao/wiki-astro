---
title: "Debugging Multithreaded Programs with GDB"
date: "2026-02-09 21:35:42"
tags:
  - software
---
# Introduction

I previously learned the basics of GDB in [this article](https://blog.csdn.net/sinat_38816924/article/details/106086366). Later, VS Code's debugger felt so convenient that I stopped using GDB directly; see [debugging C++ on Linux with VS Code](https://blog.csdn.net/sinat_38816924/article/details/124238534). GDB is still a powerful and fairly complex tool.

This article uses [`vpp/src/plugins/dpdk/device/node.c`](https://github.com/FDio/vpp/blob/master/src/plugins/dpdk/device/node.c) to explore how GDB handles multiple threads.

# Multithreaded debugging in GDB

## Useful commands

| Command | Description | When to use it |
|---|---|---|
| `info threads` | List threads, their GDB IDs, state, and current location. | Inspect the process at a glance. |
| `thread <id>` | Select a thread so later commands such as `bt` and `print` use its context. | Inspect one thread's stack or variables. |
| `thread apply` | Run one GDB command for one, several, or all threads, e.g. `thread apply all bt`. | Inspect many thread stacks at once. |
| `set scheduler-locking` | Control other threads while stepping. `on` runs only the selected thread; `step` locks other threads for a step; `off` lets all threads run (the default). | Focus on one thread without interference. |
| `break ... thread <id>` | Create a breakpoint that triggers only for the specified thread. | Avoid stops from other threads at the same location. |

## Try it

Inspect the threads of the program being debugged:

```text
(gdb) info threads
  Id   Target Id                                      Frame
* 1    Thread 0x7ffff7f29f40 (LWP 469110) "vpp_main"  0x00007ffff6ea5283 in clib_bitmap_get (ai=0x7fffb9848208, i=825) at /root/work/3rd/vpp-upstream/src/vppinfra/bitmap.h:224
  2    Thread 0x7fff9a96d640 (LWP 469113) "dpdk-intr" 0x00007ffff6b0f9fe in epoll_wait () from /lib64/libc.so.6
  3    Thread 0x7fff9916b640 (LWP 469114) "vpp_wk_0"  0x00007ffff6f31a39 in vlib_get_main_by_index (thread_index=0) at /root/work/3rd/vpp-upstream/src/vlib/global_funcs.h:32
  4    Thread 0x7fff98f6a640 (LWP 469115) "vpp_wk_1"  0x00007ffff6f2c9d5 in vlib_get_node (vm=0x7fffb8cb65c0, i=283) at /root/work/3rd/vpp-upstream/src/vlib/node_funcs.h:89
```

Set an ordinary breakpoint:

```text
(gdb) info breakpoints
No breakpoints, watchpoints, tracepoints, or catchpoints.
(gdb) break dpdk/device/node.c:385
Breakpoint 4 at 0x7fffb59fee46: dpdk/device/node.c:385. (4 locations)

(gdb) info breakpoints
Num     Type           Disp Enb Address            What
4       breakpoint     keep y   <MULTIPLE>
4.1                         y   0x00007fffb59fee46 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
4.2                         y   0x00007fffb5a0aa56 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
4.3                         y   0x00007fffb5a16ad6 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
4.4                         y   0x00007fffb5a472b6 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385

(gdb) delete breakpoints 4
```

If the `What` column shows only a source location or function, the breakpoint applies to all threads by default. This function has four different variants, so GDB shows four locations.

Suppose I only want to debug this line in thread 3. I could select thread 3 and stop all the other threads while stepping. GDB's thread-suspension mechanism uses `ptrace`; I do not know the details, so I will leave that for now.

```text
(gdb) thread 3
(gdb) set scheduler-locking on
(gdb) show scheduler-locking
Mode for locking scheduler during execution is "on".
(gdb) set scheduler-locking off
(gdb) delete breakpoints 5
```

With `scheduler-locking on`, all other threads stop, which is a fairly large side effect. Instead, make the breakpoint thread-specific:

```text
(gdb) break dpdk/device/node.c:385 thread 3
Breakpoint 6 at 0x7fffb59fee46: dpdk/device/node.c:385. (4 locations)
(gdb) info breakpoints
Num     Type           Disp Enb Address            What
6       breakpoint     keep y   <MULTIPLE>
        stop only in thread 3
6.1                         y   0x00007fffb59fee46 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
6.2                         y   0x00007fffb5a0aa56 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
6.3                         y   0x00007fffb5a16ad6 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
6.4                         y   0x00007fffb5a472b6 in dpdk_device_input at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385

(gdb) c
Continuing.

Thread 3 "vpp_wk_0" hit Breakpoint 6.1, dpdk_device_input (vm=0x7fffb8cb3b00, dm=0x7fffb636d968 <dpdk_main>, xd=0x7fffc17d6a40, node=0x7fffb96a6080, thread_index=1, queue_id=0)
    at /root/work/3rd/vpp-upstream/src/plugins/dpdk/device/node.c:385
385     bt->flags = xd->buffer_flags;
```

## Multithreaded debugging in VS Code

The same GDB commands work in VS Code. In the debug console, prefix them with `-exec`. See the [VS Code debugging guide](https://vscode.js.cn/docs/debugtest/debugging) and [a C/C++ multithreaded debugging guide](https://blog.csdn.net/2303_76255607/article/details/146204221). It is more convenient than the GDB terminal, though it does not provide table-style completion.

![](../../../assets/2026-02-09.png)
