---
title: "Introduction to VXLAN"
date: "2026-12-05 18:09:28"
tags:
  - network
---
## Summary

[RFC 7348](https://datatracker.ietf.org/doc/rfc7348/) defines VXLAN (Virtual eXtensible Local Area Network), an overlay that carries layer-2 networks across a layer-3 network.

This article builds the idea step by step:

1. Connect two VTEPs directly.
2. Add a centralized VXLAN gateway to connect multiple VTEPs.
3. Introduce EVPN, which separates the control plane so traffic does not always have to pass through one centralized VXLAN gateway. I have not configured EVPN and may never need it.

## Basic experiment

### Topology

![](../../../assets/2026-12-05-1.png)

VM1 configuration:

```sh
ip link add vxlan100 type vxlan id 100 local 192.168.80.128 remote 192.168.80.129 dstport 4789

ip link add br0 type bridge
ip link add veth1 type veth peer name veth1-peer

ip link set vxlan100 master br0
ip link set veth1 master br0

ip addr add 10.10.10.11/24 dev veth1-peer

ip link set vxlan100 up
ip link set br0 up
ip link set veth1 up
ip link set veth1-peer up
```

VM2 configuration:

```sh
ip link add vxlan100 type vxlan id 100 local 192.168.80.129 remote 192.168.80.128 dstport 4789

ip link add br0 type bridge
ip link add veth1 type veth peer name veth1-peer

ip link set vxlan100 master br0
ip link set veth1 master br0

ip addr add 10.10.10.12/24 dev veth1-peer

ip link set vxlan100 up
ip link set br0 up
ip link set veth1 up
ip link set veth1-peer up
```

### Packet flow

Capture on VM1's underlay interface `ens33` and on `vxlan100` to see packets before and after encapsulation:

1. `veth1-peer` on VM1 (`10.10.10.11`) wants to reach `veth1-peer` on VM2 (`10.10.10.12`). It broadcasts ARP.
2. `br0` floods the ARP frame to every active bridge port, including `vxlan100`.
3. VXLAN encapsulates it with outer source `192.168.80.128` and destination `192.168.80.129`.
4. The outer packet is treated as locally generated UDP and traverses the network stack again, including route lookup for the remote VTEP. From netfilter's perspective it passes through `OUTPUT` and then `POSTROUTING`.
5. VM2's VXLAN driver reads the 8-byte VXLAN header and VNI 100, then looks up `(4789, 100)` to find `vxlan100`.
6. It removes the outer IP/UDP/VXLAN headers, restores the inner Ethernet frame, and learns the inner source MAC against the remote VTEP IP in the FDB.
7. The inner frame is delivered to `br0` as a frame received on `vxlan100`, and the bridge handles it normally.

### A quick look at VXLAN in the kernel

An AI summary helped me understand the broad structure:

1. **Transmit:** Network devices share a common abstraction. A driver registers its transmit callback; the stack passes it an skb through `dev->ndo_start_xmit()`.
2. **Receive:** Receive paths are harder to unify because hardware and software devices handle packets differently.
3. **VXLAN transmit (`vxlan_xmit`):** Builds the outer UDP and VXLAN headers. Depending on configuration, outer IPv4/IPv6 fields such as ECN, DF, DSCP, and TTL can inherit values from the inner packet.
4. **VXLAN receive (`vxlan_rcv`):** The UDP stack sends packets for port 4789 to VXLAN. The driver removes the outer encapsulation and injects the inner packet into the stack as if it arrived on `vxlan100`.

## More than two VTEPs

### Three VTEPs

The experiment connected two VTEPs. Three can be connected as a full mesh:

```text
         VTEP-A
          /    \
         /      \
        /        \
    VTEP-B------VTEP-C
```

Static full mesh works at small scale but does not scale well.

### Centralized VXLAN gateway

With more VTEPs, connecting every pair is impractical. A centralized layer-2 or layer-3 gateway can solve this. Here is an example layer-3 gateway configuration:

1. The `remote` option sets a fixed peer VTEP; it is not required on every VXLAN interface.
2. Without `remote`, Linux VXLAN can use multipoint mode. The FDB selects the remote VTEP for each packet.
3. In multipoint mode, known unicast uses the FDB. Broadcast, unknown unicast, and other BUM traffic need manually configured flood entries, or they will not reach remote VTEPs.

```sh
# Create VNI 100.
ip link add vxlan100 type vxlan \
    id 100 \
    local 192.168.1.100 \
    dstport 4789 \
    dev eth0

# Create VNI 200.
ip link add vxlan200 type vxlan \
    id 200 \
    local 192.168.1.100 \
    dstport 4789 \
    dev eth0

# Bring the interfaces up.
ip link set vxlan100 up
ip link set vxlan200 up

# Enable IPv4 forwarding.
sysctl -w net.ipv4.ip_forward=1

# Configure gateway addresses for both VXLAN networks.
ip addr add 10.10.10.1/24 dev vxlan100
ip addr add 10.20.20.1/24 dev vxlan200
```

![](../../../assets/2026-12-05-2.png)

### EVPN for multiple VTEPs

With a centralized gateway, all traffic has to pass through it, even when two VTEPs are physically close. The VTEPs learn remote hosts through data-plane flooding. EVPN can avoid this by advertising information such as:

```text
MAC address: AA:AA:AA:AA:AA:AA
IP address: 10.0.0.10
VTEP: 192.168.1.10
VNI: 100
```

EVPN is a control-plane extension for VXLAN, not a different tunnel technology. The Linux kernel supports VXLAN; FRRouting (FRR) commonly implements the EVPN control plane. I have not configured FRR and do not know its setup; presumably, FRR on each VTEP advertises and receives FDB entries, while another FRR instance distributes or aggregates them.

## Where VXLAN is used

VXLAN is mainly used in large enterprise and cloud data centers with many servers, VMs, containers, or tenants. I do not work at a large company, so I mainly need enough knowledge for day-to-day situations; I may not need the more complex setups.
