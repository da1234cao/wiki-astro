---
title: "Basic Use of AF_XDP Sockets"
date: "2026-04-18 15:27:26"
tags:
  - network
---

# Introduction

I found the [VPP AF_XDP driver documentation](https://s3-docs.fd.io/vpp/26.06/developer/devicedrivers/af_xdp.html) difficult to follow before writing an AF_XDP socket example. This note introduces the data path and implements a simple ICMP echo responder. The main references are the [XDP tutorial](https://github.com/xdp-project/xdp-tutorial), [libxdp README](https://github.com/xdp-project/xdp-tools/blob/main/lib/libxdp/README.org), and [Linux AF_XDP documentation](https://docs.kernel.org/networking/af_xdp.html).

# High-performance packet I/O

High-rate packet processing usually uses preallocated buffers and descriptor rings instead of allocating memory for every packet. The NIC places received packets in an RX ring; the application dequeues descriptors, processes buffers, and places outgoing descriptors in a TX ring for the NIC to transmit. Buffers are recycled through a memory pool, often with per-thread caches.

![Packet processing overview](../../../assets/2026-04-18-1.png)

# AF_XDP data path

AF_XDP exposes a user-space packet path through an XDP program and an AF_XDP socket (XSK):

- **UMEM** is a user-allocated region of packet frames accessible to both kernel and user space.
- Each XSK is bound to a network device and receive queue and has its own RX and TX rings.
- An eBPF XDP program can use an `XSKMAP` to redirect packets to the XSK selected for the current queue.
- The **FILL** ring gives the kernel UMEM frames where it can place received packets.
- The **COMPLETION** ring returns frames after transmission so user space can recycle them.

![AF_XDP rings and UMEM](../../../assets/2026-04-18-2.png)

The receive path is: user space posts free frame addresses to FILL; the kernel places packets into those frames and posts descriptors to RX; the application consumes and processes them. For transmit, the application posts descriptors to TX, the kernel/NIC sends them, then completed frame addresses appear on COMPLETION for reuse. Each ring is single-producer/single-consumer, so applications must respect its ownership rules.

One UMEM can be shared by multiple XSKs, but FILL/COMPLETION rings are associated with queue usage and must be coordinated accordingly. Each XSK always has separate RX/TX rings. Multiple sockets attached to the same device queue do not automatically load-balance; the XDP program chooses a target in the XSK map.

# Build an ICMP echo responder

The lab attaches an XDP program at ingress. It checks that the Ethernet header is present, accepts only IPv4 ICMP packets, and redirects matching traffic to the XSK indexed by `ctx->rx_queue_index` in an `XSKMAP`. Other traffic returns `XDP_PASS` and continues through the normal kernel stack.

The user-space program creates UMEM, attaches the XDP program with libxdp, creates an XSK for each queue, and fills the FILL ring. It consumes ICMP requests from RX, swaps the Ethernet and IP source/destination addresses, changes the ICMP echo-request type to echo-reply, recomputes relevant checksums, and submits the response through TX. It then reclaims completed buffers from COMPLETION. Full example code is in the [AF_XDP demo repository](https://github.com/da1234cao/demo-2/tree/laboratory/44-af-xdp).

For the recorded test, normal kernel ICMP replies were disabled with `net.ipv4.icmp_echo_ignore_all=1`. Pings failed before the AF_XDP responder started and succeeded after it was attached:

```sh
sudo sysctl -w net.ipv4.icmp_echo_ignore_all=1
sudo ./af-xdp --filename af_xdp_kern.bpf.o -i ens224
```

# Notes from the experiment

The example used generic/SKB XDP mode on a VMware `vmxnet3` interface. Native/driver mode behaved differently in this setup, including unexpected descriptor lengths and transmit behavior; the notes do not establish whether that was a driver limitation or a configuration issue. The XDP program is intentionally a small demonstration, not a complete ICMP implementation.

Ring and UMEM ownership is the part that requires the most care. Common designs allocate one RX/TX pair per device queue. UMEM may be shared, while ring ownership and local buffer caches must still remain synchronized. The article also records an observed headroom offset in returned addresses and links to the relevant [XDP tutorial issue](https://github.com/xdp-project/xdp-tutorial/issues/448).
