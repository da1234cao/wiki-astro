---
title: "Linux Forwarding: Bridge, Routing, and NAT"
description: "Follow a packet through Linux bridge and IP netfilter hooks when bridging, routing, and NAT are enabled together."
date: "2026-12-07 16:39:00"
tags:
  - network
---

## Introduction

Layer-2 switching, layer-3 routing, and NAT are easy to understand in isolation. The forwarding path becomes less obvious when a Linux router uses all three. A common example has several LAN ports attached to a bridge, an IP address on `br-lan`, and traffic routed from the LAN to a WAN interface with source NAT. VXLAN or IPsec configuration adds another reason to understand where packets move between layers.

This article traces that path through Linux bridge and Netfilter hooks. It is also useful when implementing packet forwarding in user space: a packet is a piece of memory that passes through several modules, so a global view helps prevent accidental header corruption.

## A common LAN topology

![Typical home-router LAN topology](../../../assets/2026-12-07-1.png)

Some useful observations:

1. A frame received on a bridged LAN port is forwarded according to its destination MAC address and the bridge forwarding database. The destination may be the bridge itself or another host on the LAN.
2. Traffic addressed to the router's `br-lan` IP uses the bridge MAC and is delivered to the host stack. DHCP and management traffic are common examples.
3. A packet for a different IP subnet also uses the bridge MAC as its Ethernet destination, because the router is the sender's default gateway. Linux removes the layer-2 framing, routes the IP packet, applies SNAT if configured, and sends it through the WAN interface.

## Follow the Netfilter hooks

![Bridge and IP Netfilter hook flow](../../../assets/2026-12-07-2.png)

For a bridged Ethernet frame, the bridge path includes:

- `prerouting`: runs before the bridge forwarding decision.
- `input`: handles frames the bridge has decided are addressed to the local host, such as the router's own MAC.
- `forward`: handles frames that will pass from one bridge port to another.
- `postrouting`: runs before a bridged frame leaves through a port.
- `output`: handles locally generated frames that are sent through the bridge.

ARP also has bridge-level processing. When a frame is delivered to the host stack, its EtherType determines the next protocol path. IPv4 and IPv6 packets pass through IP Netfilter:

1. `PREROUTING` runs after a packet enters the IP stack but before route lookup; DNAT commonly happens here.
2. The routing decision selects local delivery or forwarding.
3. `INPUT` handles packets addressed to this host.
4. `FORWARD` handles packets routed through this host.
5. `POSTROUTING` runs before an IP packet leaves; SNAT commonly happens here.
6. `OUTPUT` handles IP packets generated locally.

See [iptables basics](/en/computer/network/basic-use-of-iptables/) and [nftables basics](/en/computer/network/basic-use-of-nftables/) for rule syntax.

## Minimal nftables NAT example

The family chooses the packet path (`ip` here means IPv4), the base chain attaches to a hook, and its priority orders processing at that hook. A NAT chain uses connection tracking so the mapping is established for the connection and reused for subsequent packets.

```sh
nft add table ip nat
nft 'add chain ip nat postrouting { type nat hook postrouting priority srcnat; policy accept; }'
nft add rule ip nat postrouting oifname "eth0" masquerade
```

The `type` describes the chain's processing semantics: `filter` is for packet filtering, `nat` uses connection tracking for address translation, and `route` can trigger a new route lookup when relevant header fields change.

## Final notes

The hook location is the key to understanding when a rule runs. Tables organize chains, while chains attach rules to hooks and priorities. When choosing a packet-processing approach, also consider whether eBPF fits the task better than nftables.
