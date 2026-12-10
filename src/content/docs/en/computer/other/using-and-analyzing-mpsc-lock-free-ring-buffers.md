---
title: "Using and Analyzing an MPSC Lock-Free Ring Buffer"
date: "2025-11-06 20:46:00"
tags:
  - c
  - network
---

# Introduction

Lock-free ring buffers are useful in some high-performance systems, where locks or cache misses on shared data may be unacceptable. A common alternative is per-thread state: each worker owns a ring, avoiding synchronization. When a design has many producers and consumers, however, a shared MPMC ring may be needed. Implementing one correctly is difficult, so these notes explore the MPSC library [rmind/ringbuf](https://github.com/rmind/ringbuf).

# Using rmind/ringbuf

The upstream [`t_stress.c` example](https://github.com/rmind/ringbuf/blob/master/src/t_stress.c) is a useful reference. The basic flow is:

1. Call `ringbuf_get_sizes()` to determine how much memory to allocate for the ring object and, if needed, worker objects. The ring uses a flexible array member.
2. Initialize the ring with `ringbuf_setup(ring, producer_count, buffer_size)`.
3. Each producer registers itself with `ringbuf_register(ring, worker_id)`.
4. A producer requests space with `ringbuf_acquire()`. It writes to the returned offset in the shared data buffer, then calls `ringbuf_produce()` to publish the data.
5. The consumer calls `ringbuf_consume()` to get a contiguous readable range and its offset. After reading it, the consumer calls `ringbuf_release()` so producers may reuse that space.
6. Call `ringbuf_unregister()` when a producer exits.

The example program in the source creates three producer threads and one consumer. Producers generate fixed-size records with a length and XOR checksum; the consumer validates each record before releasing the range. Atomic counters track production and consumption rates. In the sample run, throughput is around a thousand records per second, with small differences between produced and consumed totals while the program is running.

One way to consume the upstream C source from a CMake project without vendoring it into the project is `ExternalProject`:

```cmake
cmake_minimum_required(VERSION 3.14)
project(ringbuf-demo)
include(ExternalProject)

ExternalProject_Add(ringbuf_external
  GIT_REPOSITORY "https://github.com/rmind/ringbuf.git"
  GIT_TAG master
  CONFIGURE_COMMAND ""
  BUILD_COMMAND ""
  INSTALL_COMMAND "")

ExternalProject_Get_Property(ringbuf_external SOURCE_DIR)
add_library(ringbuf STATIC IMPORTED)
set_target_properties(ringbuf PROPERTIES
  IMPORTED_LOCATION "${SOURCE_DIR}/src/ringbuf.c")
target_include_directories(ringbuf INTERFACE "${SOURCE_DIR}/src")

add_executable(main main.c)
target_link_libraries(main PRIVATE ringbuf)
add_dependencies(main ringbuf_external)
```

# Reading the implementation

## Memory ordering

In concurrent code, compiler optimizations, CPU out-of-order execution, and cache visibility can make operations appear in a different order to different threads. GCC atomic built-ins provide memory-order constraints. `__ATOMIC_RELAXED` guarantees atomicity without ordering unrelated operations; `ACQUIRE` and `RELEASE` establish synchronization when used as a matching hand-off; `ACQ_REL` combines both; and `SEQ_CST` imposes a single global order on sequentially consistent operations. `CONSUME` expresses dependency ordering, but in practice acquire ordering is commonly used instead.

Consider two flags, `x` and `y`, initially false, and two writer threads that set one flag each. One reader waits for `x` then checks `y`; another waits for `y` then checks `x`. With only relaxed operations, both readers may observe their own flag as set and the other as unset. Sequential consistency rules out that outcome by making all participating threads agree on a single order of the writes and reads. The stronger ordering can have a performance cost, so algorithms should use the weakest ordering that is correct.

## The ABA problem in CAS

Compare-and-swap checks whether a location still contains an expected value and, if so, replaces it atomically. Suppose a thread reads a queue head pointer `A` and pauses. Another thread removes that node and later allocates a different node at the same address. The pointer has changed from A to another value and back to A, so the first thread's CAS may succeed even though the object at that address has a different lifetime. This is the ABA problem.

A common mitigation pairs the pointer with a monotonically increasing version counter. Each update increments the counter, so the same address with a newer generation no longer compares equal to the original pointer-and-version pair.

## Ring-buffer structure

The article's diagrams show the producer and consumer ranges: [single producer/consumer flow](../../../assets/2025-11-06-1.png) and [the MPSC state](../../../assets/2025-11-06-2.png).

In rmind/ringbuf, `next` marks the start of available space. Producers compete to reserve ranges, retrying when a CAS fails. If a reservation wraps around the end of the buffer, other producers are held until the wrap is complete. Reserved space becomes visible to the consumer only after it is written and published.

The `written` position and the minimum of `seen_off` and `next` describe the completed data available to the consumer. When `next` has wrapped below `written`, the completed region continues from `written` to the end of the buffer. The implementation is compact, but its concurrent branches are subtle; this explanation is only a high-level reading of the algorithm.

# Final notes

Use this library cautiously in production unless it has been validated for the workload and failure modes at hand. I do not have a recommendation for a different lock-free ring buffer; the main lesson is that MPSC/MPMC synchronization is difficult to implement and reason about correctly.
