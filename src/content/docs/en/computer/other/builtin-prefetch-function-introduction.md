---
title: "Introduction to `__builtin_prefetch`"
date: "2025-12-09 20:21:13"
tags:
  - network
---
# Introduction

High-performance networking software such as VPP and DPDK often processes packets in batches. Batching spreads context-switch overhead across packets and lets the CPU load data for several packets into cache at once, reducing waits on main memory.

This article introduces GCC's [`__builtin_prefetch`](https://gcc.gnu.org/onlinedocs/gcc/Other-Builtins.html), explains its behavior, and measures its effect in an experiment.

# About `__builtin_prefetch`

## Basic usage

`__builtin_prefetch` hints that the CPU should load data from main memory into cache before the program needs it, reducing cache-miss latency:

```c
void __builtin_prefetch (const void *addr, ...)
```

It accepts one to three arguments:

- `addr`: address of the data to prefetch (required).
- `rw`: expected access type (optional; defaults to `0` for read, `1` for write).
- `locality`: temporal locality (optional; defaults to `3`). `0` means no expected reuse; `1`, low; `2`, moderate; and `3`, high locality, so the data should be kept in cache if possible.

The function does not select a particular cache level. These are hints to the compiler and CPU; the goal is usually to put data in a cache close to the core, such as L1 or L2. It generally prefetches a whole cache line, whose size depends on the processor; 64 bytes is common on modern CPUs.

Keep these points in mind:

- Correctness comes first: the builtin does not validate the address. An invalid address such as `NULL` usually does not crash the program, but the prefetch is useless. The address expression must still be valid.
- Prefetch early enough for the data to arrive before use. Too early can evict useful cache data; too late may not help.
- Do not prefetch blindly. It can pollute the cache and evict data that the program really needs.
- At high optimization levels such as `-O3`, the compiler may already prefetch efficiently, so manual hints can be ineffective or harmful.
- This is a compiler extension rather than standard C or C++. GCC and Clang support it, but behavior and results vary by CPU architecture.

## How it works

If a program always ran one instruction at a time—load data, then execute—prefetching would not help, since the load would still take time. Prefetching helps because CPU pipelines can overlap memory access with execution of other instructions. I only remember a little about pipelines from my computer architecture class; other sources can explain them in more depth.

# Experiment

This test is based on [VPP's missing prefetches notes](https://wiki.fd.io/view/VPP/Missing_Prefetches) and uses the [VPP sample plugin](https://s3-docs.fd.io/vpp/25.10/developer/plugindoc/sample_plugin_doc.html).

```sh
# Connect two NICs with xconnect.
set interface state ens161 up
set interface state ens224 up
set interface l2 xconnect ens161 ens224
set interface l2 xconnect ens224 ens161

# Build the sample plugin.
SAMPLE_PLUGIN=yes make build
cp ./build-root/build-vpp_debug-native/sample-plugin/lib/vpp_plugins/sample_plugin.so ./build-root/build-vpp_debug-native/vpp/lib64/vpp_plugins/

# Use TRex to send traffic through the two NICs.
```

With the prefetch builtin, the sample node took about `2.33e2` clock cycles per call:

```text
Thread 2 vpp_wk_1 (lcore 3)
Time 96.8, 10 sec internal node vector rate 14.85 loops/sec 1453675.30
  vector rates in 3.9435e4, out 3.9435e4, drop 0.0000e0, punt 0.0000e0
             Name                 State         Calls          Vectors        Suspends         Clocks       Vectors/Call
dpdk-input                       polling         215610621         3817733               0          2.98e4             .02
ens224-output                    active             259829         3817733               0          2.25e2           14.69
ens224-tx                        active             259829         3817733               0          1.42e4           14.69
interface-output                 active             259829         3817733               0          3.74e2           14.69
sample                           active             259829         3817733               0          2.33e2           14.69
```

After removing the prefetch, the sample node took about `2.73e2` cycles:

```text
Thread 2 vpp_wk_1 (lcore 3)
Time 204.6, 10 sec internal node vector rate 14.61 loops/sec 1587833.16
  vector rates in 1.7476e4, out 1.7476e4, drop 0.0000e0, punt 0.0000e0
             Name                 State         Calls          Vectors        Suspends         Clocks       Vectors/Call
dpdk-input                       polling         537679641         3575261               0          7.63e4             .01
ens224-output                    active             256434         3575261               0          2.26e2           13.94
ens224-tx                        active             256434         3575261               0          1.33e4           13.94
interface-output                 active             256434         3575261               0          3.74e2           13.94
sample                           active             256434         3575261               0          2.73e2           13.94
```

That is about a 15% improvement: `(2.73e2 - 2.33e2) / 2.73e2`. In a real network, first check whether cache misses are actually the bottleneck; consider prefetching only if they are.

# Another note

The [VPP sample plugin source](https://github.com/FDio/vpp/blob/master/src/examples/sample-plugin/sample/node.c#L347C15-L347C29) also has an interesting vector shuffle:

```c
src_dst0 = ((u8x16 *) en0)[0];
src_dst1 = ((u8x16 *) en1)[0];
src_dst0 = u8x16_shuffle (src_dst0, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3,
                          4, 5, 12, 13, 14, 15);
src_dst1 = u8x16_shuffle (src_dst1, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3,
                          4, 5, 12, 13, 14, 15);
((u8x16 *) en0)[0] = src_dst0;
((u8x16 *) en1)[0] = src_dst1;

typedef __attribute((vector_size(16))) u8 u8x16

#if defined(__GNUC__) && !defined(__clang__)
#define __builtin_shufflevector(v1, v2, ...)                                  \
  __builtin_shuffle ((v1), (v2), (__typeof__ (v1)){ __VA_ARGS__ })
#endif

#define u8x16_shuffle(v1, ...)                                                \
  (u8x16) __builtin_shufflevector ((u8x16) (v1), (u8x16) (v1), __VA_ARGS__)
```

See GCC's [vector extensions](https://gcc.gnu.org/onlinedocs/gcc/Vector-Extensions.html). `__builtin_shuffle` rearranges vector elements at compile time. Instead of a runtime loop, the compiler can emit one or a few SIMD instructions. I still would not use these builtins casually: they are hard to write and maintain. Losing a little performance at the software level can be an acceptable trade-off.
