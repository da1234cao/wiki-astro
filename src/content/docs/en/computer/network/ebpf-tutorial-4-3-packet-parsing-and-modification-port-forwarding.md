---
title: "eBPF Tutorial 4.3: Packet Parsing and Rewriting for Port Forwarding"
date: "2024-08-26 19:33:29"
tags:
  - ebpf
  - xdp
---

# Introduction

This tutorial builds on [eBPF tutorial 4.2: using a BPF map for traffic statistics](https://blog.csdn.net/sinat_38816924/article/details/141400532). It adapts the packet parsing and rewriting exercises from the upstream [xdp-tutorial parsing sample](https://github.com/xdp-project/xdp-tutorial/blob/master/packet01-parsing/README.org) and [rewriting sample](https://github.com/xdp-project/xdp-tutorial/blob/master/packet02-rewriting/README.org).

I have parsed Ethernet, IP, and TCP headers in other code, so a basic XDP example is approachable. A complete packet parser is easy to get wrong, though; this example uses parsing helpers from libxdp rather than implementing every boundary check from scratch.

# Port forwarding

The kernel program uses one BPF map for port-forwarding rules configured from user space and another for per-port packet statistics. When a frame arrives, XDP parses Ethernet and IPv4/IPv6 headers, then TCP. If the destination port matches a rule, it rewrites the TCP destination port and updates the TCP checksum before allowing the packet into the normal network stack.

The source example uses `xdp_forward_map` for the old-to-new port mapping and `xdp_stats_map` for counters. It demonstrates two checksum strategies: an incremental one's-complement update and `bpf_csum_diff()`. The example's working version snapshots the old TCP header, changes the destination port, computes the checksum difference, folds carries, and writes the new checksum. Parsing must check `data_end` before dereferencing each header, as required by the eBPF verifier.

The user-space program loads and attaches the XDP program, inserts forwarding rules into the map, and reads statistics. Shared structure definitions live in a header so the kernel and user-space sides agree on map value layouts. Full C sources and the build commands are in the original tutorial; accompanying diagrams show [sample output](../../../assets/2024-08-26-1.png) and [checksum calculation](../../../assets/2024-08-26-2.png).

## Build and run

Build with clang/LLVM and the libbpf/libxdp headers and libraries available. Attach the program to the chosen interface, then add the port mapping through the user-space control program. In the recorded test, a client at `10.0.1.10` connects to port `10000` on interface `ens19` (`10.0.1.15`); XDP rewrites the TCP destination port to `22`.

Inspect both user-space statistics and kernel logging while testing. If packets reach the application with a bad checksum, verify the exact checksum update and byte order. See [Computing the Internet Checksum](/en/computer/network/computing-the-internet-checksum/) for the underlying one's-complement arithmetic.
