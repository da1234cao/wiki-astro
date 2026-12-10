---
title: "Programming Considerations for Performance-Sensitive Code"
date: "2025-11-21 10:12:20"
tags:
  - network
---
# Introduction

Networking code is often performance-sensitive, so a few details deserve attention. These notes are based on the [DPDK Performance Optimization Guidelines](https://doc.dpdk.org/guides/prog_guide/perf_opt_guidelines.html).

# Writing efficient code

## Memory

1. Avoid copying and concatenating strings on the data path. I often use `snprintf` because it guarantees a trailing `\0` even when the buffer is too small, but flame graphs showed me that it can add noticeable cost. VPP traces avoid building strings on the data path by using callbacks. That is faster, but its TLV-based custom memory format needs careful handling; an out-of-bounds write can be disastrous.
2. Avoid `malloc`/`free` on the data path. I do not know exactly how much overhead the Linux heap adds, but it certainly involves system calls, which are best avoided here. Data paths generally use dedicated user-space memory pools. VPP's [pool](https://fdio-vpp.readthedocs.io/en/latest/gettingstarted/developers/infrastructure.html#pools) is per-thread and awkward to share across threads. Mempools are often paired with rings. A C mempool and ring that are both open source and convenient to use can be hard to find; I have used [an MPSC lock-free ring buffer](/en/computer/other/using-and-analyzing-mpsc-lock-free-ring-buffers/).
3. Avoid concurrent access to the same memory on multiple cores. Logging is usually impractical on a data path, so counters are often the main debugging tool. Shared writes cause cache misses. A couple of years ago, atomic counters performed poorly on a 128-core CPU. VPP's [statistics](https://s3-docs.fd.io/vpp/25.10/developer/corefeatures/stats.html#statistics) are per-thread, which makes sense for a data path. The output code in [`vpp_prometheus_export.c`](https://github.com/FDio/vpp/blob/master/src/vpp/app/vpp_prometheus_export.c) is hard to maintain; [govpp's stats client](https://github.com/FDio/govpp/tree/master/adapter/statsclient) wraps that code but does not solve the underlying problem.
4. Avoid remote NUMA memory access. The physical layout makes the reason intuitive, even if I cannot give a precise explanation.
5. Avoid locks on the data path. VPP handles this well: control-plane changes can briefly block the data plane, and those changes are usually infrequent. [VPP barriers](/en/computer/software/vpp-barrier-introduction-notes/) are one approach. RCU is another, but is more involved and protects only the memory referenced by a pointer. VPP's [rwlock](https://github.com/FDio/vpp/blob/master/src/vppinfra/lock.h) uses atomics, but shared atomic variables can cause cache misses across CPUs.

## Other considerations

1. Use inline functions where appropriate to avoid function-call overhead.
2. Use branch prediction hints where they fit.
3. Compile for a specific CPU when appropriate, using [GCC's x86 options](https://gcc.gnu.org/onlinedocs/gcc/x86-Options.html). The resulting binary may not run on CPUs without those instructions, which can require separate builds. VPP can apparently package support for multiple instruction sets in one binary; I have not investigated how.
4. Enable link-time optimization (LTO) to allow inlining across modules.
5. Use `perf` to find hot spots: [Basic use of perf](/en/computer/software/basic-use-of-perf/) and [A VMware perf error](/en/computer/software/vmware-perf-error/).
6. Use AddressSanitizer (ASan) to find memory errors. It does not seem to catch every leak. Recently, a service leaked memory under load and ASan did not report it. Since the process never exits, ASan may not know whether allocated memory is still in use or was forgotten.
