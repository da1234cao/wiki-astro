---
title: "A Basic Introduction to nftables"
date: "2025-08-16 10:05:23"
tags:
  - network
---
# Introduction

At work I mostly encounter [iptables](/en/computer/network/basic-use-of-iptables/). [nftables](https://www.netfilter.org/projects/nftables/index.html) is its successor. Linux has supported nftables since kernel 3.13, and it is now mature enough that it is often the preferred choice when setting up firewall rules.

See the [nftables wiki](https://wiki.nftables.org/wiki-nftables/index.php/Main_Page), its [quick reference](https://wiki.nftables.org/wiki-nftables/index.php/Quick_reference-nftables_in_10_minutes), and the [`nft` manual](https://www.mankier.com/8/nft). This note covers only the basics; I will learn more if I need it at work.

# Basic usage

## Terminology

- **Ruleset:** A general term for all tables and chains configured in the kernel.
- **Table:** A container for chains, sets, and stateful objects. A table is identified by an address family and a name. Address families include `ip`, `ip6`, `inet`, `arp`, `bridge`, and `netdev`.
- **Chain:** A container for rules that belongs to a table. Chain types include `filter`, `nat`, and `route`. Chains attach to hooks such as `prerouting`, `input`, `output`, and `postrouting`. Multiple chains can attach to one hook. Their signed integer priorities determine traversal order: lower values run first. Common priorities include `raw` (-300), `mangle` (-150), and `filter` (0).
- **Rule:** An instruction added to a particular chain in a table.

## Example

```sh
# Create a table in the inet family (IPv4 and IPv6).
nft add table inet filter

# Add an input filter chain with priority 0 and an accept policy.
nft add chain inet filter input \{ type filter hook input priority 0 \; policy accept \; \}

# Accept TCP connections to the listed service ports.
nft add rule inet filter input tcp dport \{ telnet, ssh, http, https \} accept
```

An incoming packet follows this path:

1. It arrives on a network interface. Routing determines that it is for the local host, so it reaches the `input` hook.
2. The hook may have several chains attached. Each has a numeric priority; a lower value means it runs earlier.
3. The chains are evaluated in priority order. A matching rule applies its action.

![](../../../assets/2025-08-16.png)
