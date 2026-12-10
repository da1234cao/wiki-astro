---
title: "Introduction to ARP"
date: "2026-03-28 10:53:07"
tags:
  - network
---
## Introduction

ARP (Address Resolution Protocol) maps IPv4 addresses to physical MAC addresses. This article covers its purpose, packet format, and message flow. For the protocol specification, see [RFC 826](https://datatracker.ietf.org/doc/rfc826/).

## What ARP does

### A short note about routing

Routing determines the next-hop IP address. The next hop is the first router or host that receives a packet after the current machine sends it. ARP maps an IP address to a MAC address. In a routed packet, this is the **next-hop IP**, not the packet's destination IP. ARP itself does not know whether an address is a next hop or the final destination; it only maps IP to MAC. But understanding routing explains why ARP looks up the next hop.

Here is my machine:

- The internal host has an `ens160` interface with IP `192.168.59.111`.
- Its default gateway is `192.168.58.1`. If no more-specific route matches, it sends the packet through `ens160` to this gateway.

```text
2: ens160: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP group default qlen 1000
    link/ether 00:0c:29:78:ea:80 brd ff:ff:ff:ff:ff:ff
    inet 192.168.59.111/23 brd 192.168.59.255 scope global dynamic noprefixroute ens160
       valid_lft 78739sec preferred_lft 78739sec
    inet6 fe80::20c:29ff:fe78:ea80/64 scope link noprefixroute
       valid_lft forever preferred_lft forever

root@localhost ~# ip route
default via 192.168.58.1 dev ens160 proto dhcp src 192.168.59.111 metric 100
192.168.58.0/23 dev ens160 proto kernel scope link src 192.168.59.111 metric 100
```

When this host visits `www.baidu.com`, what is the packet's destination MAC: Baidu's MAC, or something else? `traceroute` shows the routers a packet passes through. For example:

```text
root@localhost ~ [SIGINT]# traceroute -4 www.baidu.com -n -N 1 -q 1 -p 33434
traceroute to www.baidu.com (220.181.111.1), 30 hops max, 60 byte packets
 1  192.168.58.1  4.195 ms
 2  192.168.101.21  4.937 ms
 3  192.168.16.1  3.901 ms
 4  114.64.231.113  4.953 ms
 5  192.168.36.9  7.066 ms
 6  192.168.155.37  9.014 ms
 7  192.168.35.1  6.837 ms
 8  *
 9  36.110.255.61  9.856 ms^C
```

I also captured the traffic. I wanted to capture only the `traceroute` process, but `tcpdump` cannot filter by process; [`ptcpdump`](https://github.com/mozillazg/ptcpdump) can.

```sh
# icmp[0] is the ICMP type:
#   11 = Time Exceeded (reply from an intermediate router)
#   3  = Destination Unreachable (reply from the destination; pair with code=3)
# traceroute uses UDP by default and starts at destination port 33434.
# Capture traceroute requests and responses.
tcpdump -i ens160 -vvv -nn '(udp and portrange 33434-65535) or icmp[0] = 11 or icmp[0] = 3' -w traceroute.pcapng
```

The capture showed destination MAC `48:73:97:96:38:22`:

![](../../../assets/2026-03-28-1.png)

The neighbor table shows this is the MAC address of the default gateway `192.168.58.1`:

```text
root@localhost ~# ip neigh
192.168.58.177 dev ens160 lladdr 78:af:08:2b:5e:a8 REACHABLE
192.168.58.1 dev ens160 lladdr 48:73:97:96:38:22 REACHABLE
fe80::4a73:97ff:fe96:3822 dev ens160 lladdr 48:73:97:96:38:22 router STALE
```

So ARP resolves the next-hop IP to its MAC, not the packet's destination IP. ARP itself does not care which IP it resolves; it performs the mapping. Network layers have several protocols, but the physical link carries Ethernet frames. ARP maps IPv4 addresses to MACs; NDP does the same for IPv6.

## ARP packet format

Clear the neighbor table and capture ARP traffic:

```sh
ip neigh flush all
tcpdump -vvv -i ens160 "arp" -w arp.pcapng
```

The packet has an Ethernet header followed by the ARP message:

```text
    Ethernet transmission layer (not necessarily accessible to the user):
        48.bit: Ethernet address of destination
        48.bit: Ethernet address of sender
        16.bit: Protocol type = ether_type$ADDRESS_RESOLUTION
    Ethernet packet data:
        16.bit: (ar$hrd) Hardware address space (e.g., Ethernet, Packet Radio Net.)
        16.bit: (ar$pro) Protocol address space. For Ethernet hardware, this is from the set of type fields ether_typ$<protocol>.
         8.bit: (ar$hln) byte length of each hardware address
         8.bit: (ar$pln) byte length of each protocol address
        16.bit: (ar$op) opcode (ares_op$REQUEST | ares_op$REPLY)
        nbytes: (ar$sha) Hardware address of sender of this packet, n from the ar$hln field.
        mbytes: (ar$spa) Protocol address of sender of this packet, m from the ar$pln field.
        nbytes: (ar$tha) Hardware address of target of this packet (if known).
        mbytes: (ar$tpa) Protocol address of target.
```

### Request and reply

![ARP request](../../../assets/2026-03-28-2.png)

![ARP response](../../../assets/2026-03-28-3.png)

## ARP processing

### Sending a packet

When the network layer sends a packet down the stack, routing selects the next-hop protocol address and the hardware interface to use.

```text
1. The link layer asks the address-resolution module for a mapping.
2. The module looks up <protocol type, target protocol address> locally.
3. If found, it returns the 48-bit Ethernet address to the caller, and the driver sends the packet.
4. If not found:
   - The current packet may be dropped (the upper layer is expected to retry).
   - The host builds an Ethernet frame with ether_type$ADDRESS_RESOLUTION.
   - It fills in the ARP fields: Ethernet hardware type, protocol type, address lengths,
     REQUEST opcode, local sender MAC/IP, and target protocol address. The target MAC
     may be empty or the broadcast address.
   - It broadcasts the request to hosts on the Ethernet segment selected by routing.
```

### Receiving and processing a packet

When the Ethernet layer receives an ARP packet, the address-resolution module processes it:

```text
1. If the hardware type (ar$hrd) is unsupported, drop the packet.
2. Optionally validate the hardware address length (ar$hln).
3. If the protocol type (ar$pro) is unsupported, drop the packet.
4. Optionally validate the protocol address length (ar$pln).
5. If <protocol type, sender protocol address> is already in the mapping table,
   update its hardware address from the packet.
6. If this host is not the target protocol address (ar$tpa), drop the packet.
7. If no mapping was updated, add <protocol type, sender IP, sender MAC> to the table.
8. Only now check the opcode. If it is not REQUEST, drop it; a reply needs no response.
9. For a request, swap sender and target addresses, fill in this host's addresses as
   the sender, set opcode REPLY, and send a unicast reply on the interface that received it.
```

This lets every host learn a sender's new address from one broadcast request. The algorithm is only a reference; the `merge_flag` logic seems redundant. It could be simpler to reply first and then update the neighbor table. Linux does this in [`arp_process`](https://github.com/torvalds/linux/blob/master/net/ipv4/arp.c).

### Neighbor-entry aging

The protocol does not specify how neighbor entries expire, but an aging mechanism is necessary. Suppose host A learned B's MAC address. If B is replaced by B' with the same IP but a different MAC, A's stale mapping will prevent communication if B' has not sent anything to refresh it.

## Appendix: basic traceroute usage

[`traceroute(8)`](https://man7.org/linux/man-pages/man8/traceroute.8.html) finds the path packets take by sending probes with small TTL values and listening for ICMP Time Exceeded messages from gateways.

1. It starts with TTL 1 and increases the value each round.
2. It stops when the destination returns ICMP Port Unreachable or a TCP RST, or when it reaches the maximum hop count (30 by default).
3. By default, it sends three probes per TTL and prints the hop, gateway, and each round-trip time.
4. If a hop's probes receive replies from different gateways, it prints each responder.
5. A probe with no response before timeout is shown as `*`.

In the command above:

- `-4` forces IPv4 (ARP applies to IPv4; IPv6 uses NDP).
- `-n` skips reverse DNS lookups.
- `-N` controls the number of simultaneous probes. The default is 16; I set it to 1 to see each request and reply in order.
- `-q` sets probes per hop (default 3).
- `-p` sets the base destination port; it increments for each probe, which helps identify the corresponding TTL from a reply.
