---
title: "Introduction to TPROXY"
date: "2025-09-17 20:58:43"
tags:
  - network
---

# Introduction

On public Wi-Fi, a first HTTP request may be redirected to a login page. This note builds a small similar example: intercept TCP connections to port 80 and return a custom response. The goal is to understand Linux TPROXY, a transparent-proxy mechanism. Basic familiarity with packet-filter rules helps; see [nftables basics](/en/computer/network/basic-use-of-nftables/).

# What makes TPROXY transparent?

![Transparent proxy illustration](../../../assets/2025-09-17-1.png)

The proxy can sit between client A and server C while each endpoint continues to use the original peer address. Unlike DNAT, TPROXY does not rewrite the packet's destination IP or port. The proxy instead associates the packet with a local transparent socket. This is why the packet filter rule alone is not the whole setup: policy routing must deliver the marked packet to the local host stack.

# Lab: intercept HTTP

In the lab, a client (`192.168.38.255`) sends traffic through a Rocky Linux router at `192.168.38.248`. Enable IPv4 forwarding on the router and direct the client's default route through it. The topology is shown here:

![TPROXY lab topology](../../../assets/2025-09-17-2.png)

Start the example captive-portal program from [FarFetchd/simple_tproxy_example](https://github.com/FarFetchd/simple_tproxy_example), listening on the router address. Then mark incoming HTTP packets with TPROXY and route marked packets locally:

```sh
iptables -t mangle -A PREROUTING -i ens160 -p tcp --dport 80 \
  -j TPROXY --on-ip 192.168.38.248 --on-port 1234 --tproxy-mark 1/1
ip rule add fwmark 1/1 table 1
ip route add local 0.0.0.0/0 dev lo table 1
```

The mangle `PREROUTING` rule selects TCP port 80 and assigns mark 1 while associating the packet with the transparent proxy socket on port 1234. The policy rule sends marked packets to routing table 1. Its local route delivers them to the host's socket lookup, where the proxy receives the original traffic. In the example, `curl http://1.1.1.1` returns a custom message saying the request was intercepted.

The mark and local route matter because a packet whose destination is still a remote server would otherwise be routed onward. TPROXY preserves the original packet headers; it changes how the kernel selects the receiving socket.

# Kernel mechanism

The implementation is in the kernel's `net/netfilter/xt_TPROXY.c`. The kernel can select a socket using the packet's protocol and addresses/ports, then associate the incoming packet with a transparent-proxy socket even though that socket's tuple is not a normal local destination. A proxy application receives the request and can open a separate connection to the real server. Return traffic is handled by the proxy in the other direction.

This experiment demonstrates the concept rather than covering every production detail. Review the example source and the kernel implementation before using TPROXY in a real gateway.
