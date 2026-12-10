---
title: "Proxy ARP and Gratuitous ARP"
date: "2026-03-30 20:38:30"
tags:
  - network
---

## Introduction

[ARP](/en/computer/network/arp-introduction/) maps an IPv4 address to a link-layer MAC address so a host can send frames on Ethernet. This article introduces two related cases: Proxy ARP and gratuitous ARP. The notes are conceptual, with a small gratuitous-ARP experiment.

## Proxy ARP

References: [RFC 1027](https://datatracker.ietf.org/doc/html/rfc1027) and Cisco's [Proxy ARP overview](https://www.cisco.com/c/zh_cn/support/docs/ip/dynamic-address-allocation-resolution/13718-5.html).

Proxy ARP can bridge a host's subnet assumptions with a router's actual network layout. For example, hosts A (`10.1.1.10/16`) and B (`10.1.2.20/16`) believe they share a subnet, while the router has separate `/24` interfaces for `10.1.1.0/24` and `10.1.2.0/24` with Proxy ARP enabled.

When A wants to reach B, it believes B is on-link and broadcasts an ARP request. The router receives the request and checks that the target is not one of its own addresses, that it has a route to the target, and that the route uses a different interface from the incoming one. If so, it replies with its incoming interface's MAC address while claiming the target IP. A caches that mapping and sends the IP packet to the router. The router then routes the unchanged IP packet out the other interface, resolving B's real MAC there.

The tradeoff is that A's ARP cache maps B's IP to the router's MAC, not B's. Proxy ARP can let hosts communicate across physical networks without knowing about the subnet boundary, especially when hosts use a broad mask. It can also obscure a network design that would be clearer with correctly separated subnets and normal routing.

## Gratuitous ARP

Gratuitous ARP (GARP) is an unsolicited ARP broadcast that announces or probes an IPv4-to-MAC mapping. Typically, the sender and target protocol addresses are the sender's own IP, and the Ethernet destination is broadcast. It is not a reply to a conventional request.

GARP can help detect an address conflict when an interface comes up and can notify peers that an IP address now has a different MAC address, such as after a NIC or failover change. [RFC 5227](https://datatracker.ietf.org/doc/html/rfc5227) is the closest related specification for IPv4 address conflict detection.

To ask Linux to emit announcements when an interface comes up, enable `arp_notify` and cycle the link:

```sh
sudo sysctl -w net.ipv4.conf.ens160.arp_notify=1
sudo ip link set ens160 down
sudo ip link set ens160 up
```

Another example sends a reply-form GARP with `arping`:

```sh
sudo arping -A -c 1 -I ens160 192.168.59.111
```

Capture on another host in the same broadcast domain to observe the announcement. The example captures are [link-up announcement](../../../assets/2026-03-30-1.webp) and [reply-form announcement](../../../assets/2026-03-30-2.webp).

## Linux ARP controls

Linux exposes ARP behavior through per-interface sysctls under `net.ipv4.conf`. `default` supplies values for newly created interfaces, `all` contributes to global effective behavior, and `<interface>` holds an interface-specific setting. The combination rule depends on the setting; several use the maximum of `all` and interface values.

| Setting | Main purpose |
| --- | --- |
| `arp_ignore` | Controls when the host replies to ARP requests |
| `arp_announce` | Controls source address selection for outgoing ARP |
| `arp_filter` | Uses routing information to decide whether to reply |
| `arp_accept` | Controls learning from gratuitous ARP |
| `arp_notify` | Sends announcements when addresses or links change |
| `drop_gratuitous_arp` | Drops incoming gratuitous ARP |
| `proxy_arp` | Enables proxy responses for routed targets |

For `arp_ignore`, the commonly used values are: `0` replies according to the default behavior; `1` replies only when the target IP is configured on the incoming interface; `2` additionally requires sender and target to be on the same subnet; `3` suppresses replies for host-scope addresses; `8` disables ARP replies. Values 4–7 are reserved. Consult the kernel's [IP sysctl documentation](https://www.kernel.org/doc/Documentation/networking/ip-sysctl.txt) for exact version-specific semantics.
