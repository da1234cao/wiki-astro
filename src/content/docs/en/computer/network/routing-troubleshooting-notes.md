---
title: "Notes on Troubleshooting Linux Routing"
date: "2026-05-14 21:34:16"
tags:
  - network
---

## The problem

I develop in a bridged VMware Linux VM with several virtual network devices. The company repository is reachable through NetBird VPN; v2rayA creates a TUN interface for proxied traffic; and the program under test creates a TAP interface. When that program started, external HTTP requests stopped working even though DNS resolution and what looked like a TCP handshake succeeded.

```text
wget www.baidu.com
Resolving www.baidu.com... 110.242.69.21, 110.242.70.57, ...
Connecting to www.baidu.com|110.242.69.21|:80... connected.
HTTP request sent, awaiting response... No data received.
```

## Policy routing

Ordinary destination-based routing chooses a next hop by looking up the destination address in a routing table. Linux can have multiple tables, so policy rules (`ip rule`) select which table to consult based on packet attributes such as source, input interface, mark, or protocol. The selected table then performs the normal destination lookup. If it has no matching route, rule processing can continue.

```text
packet -> ip rule -> routing table -> next hop
```

## What the rules showed

The VM had routes installed by both NetBird and v2rayA. One policy rule sent non-loopback traffic through table `2022`, whose default route was `tun0`. Other rules excluded some DNS or marked traffic and selected different tables. Multiple VPN clients on one host make the path difficult to reason about; inspect both `ip rule` and every referenced table with `ip route show table <id>`.

### Why did DNS work?

`/etc/resolv.conf` pointed to `100.115.46.57`, the host's own NetBird interface address. The DNS query therefore matched a more specific policy route and was handled by NetBird, even while ordinary application traffic was sent toward the v2rayA tunnel.

### Why did the TCP handshake appear to succeed?

Capturing with `tcpdump -i any` showed SYN, SYN-ACK, and ACK on `tun0`, followed by an HTTP request with no response body. That only proves the proxy path established a TCP session; it does not prove the remote HTTP exchange completed. The proxy may synthesize or relay handshake packets while the tunnel's later forwarding path is failing.

### How does the proxy avoid sending its own traffic back into its TUN?

The visible `ip rule` output did not show an obvious v2ray mark rule. The V2Ray configuration may bind outbound connections to a physical source address using `sendThrough`; querying the route for that source can confirm whether it exits through the physical interface. The actual v2rayA behavior in this setup was not conclusively identified, so this remains a hypothesis rather than a diagnosis.

## A practical debugging sequence

1. Check `ip rule` and note rule priorities.
2. Inspect each table referenced by a matching rule.
3. Check `/etc/resolv.conf` and identify which interface owns the DNS server address.
4. Use `ip route get <destination> from <source>` to see the selected route.
5. Capture traffic on `any`, the physical NIC, and each TUN/TAP interface. Follow the packet beyond the handshake and look for the missing response.

The main lesson from this incident is that multiple VPNs, policy-routing rules, and virtual interfaces can make a successful DNS lookup or TCP handshake misleading. Trace the actual packet path before changing routes.
