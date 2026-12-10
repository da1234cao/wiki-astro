---
title: "Introduction to Ethernet Switches"
date: "2026-01-24 16:13:34"
tags:
  - network
---
Note: I have not developed or maintained switches in production. I am also not very good at networking coursework, so consider this a refresher rather than an expert guide.

# Layer-2 switches

A layer-2 switch forwards Ethernet frames within a LAN based on MAC addresses. Its main operations are **learning, forwarding/filtering, and flooding**, along with MAC-table aging and Spanning Tree Protocol to prevent loops.

![](../../../assets/2026-01-24-1.png)

When a switch receives a frame, it learns the source MAC and incoming port and stores the mapping in its MAC forwarding table. If that MAC already exists, it refreshes the entry's aging timer. It then looks up the destination MAC:

- **Known unicast:** Forward the frame only through the mapped port. If the destination is on the incoming port, filter it instead of forwarding it elsewhere.
- **Unknown unicast:** Flood the frame to all other ports in the same VLAN, except the incoming port.
- **Broadcast and multicast:** Flood in the same way.

# VLANs

References: [a VLAN overview](https://cloud.tencent.com/developer/article/1412795), [the IEEE 802.1Q frame format](https://support.huawei.com/enterprise/zh/doc/EDOC1100088136/34cc009b), and [a VLAN inter-subnet example](https://support.huawei.com/enterprise/zh/doc/EDOC1100130778/516eb78d).

## Why VLANs?

A VLAN logically divides one physical LAN into separate broadcast domains. Without VLANs, a broadcast would reach every host on the network and add unnecessary load.

![](../../../assets/2026-01-24-2.png)

VLAN membership can be assigned in several ways:

- **Port-based:** Assign a switch port to a VLAN. This is the simplest and most common approach.
- **MAC-based:** Assign devices according to their MAC address. A device remains in the same VLAN if it changes ports, but setup is more complex.
- **IP subnet-based:** Assign VLANs based on IP addresses. This can simplify management, but changing a user's IP can change VLAN membership.

## VLAN frame format

IEEE 802.1Q inserts a 4-byte VLAN tag after the destination and source MAC addresses and before the EtherType. The tag identifies the VLAN.

![](../../../assets/2026-01-24-3.png)

## Communication between VLANs

Layer-2 switching isolates VLANs to contain broadcasts. To communicate between VLANs, traffic must be routed.

![](../../../assets/2026-01-24-4.png)

### Trunk and access ports

An **access** port connects an end device:

- On receive, an untagged frame is assigned the VLAN configured as the port's PVID. A tagged frame with a different VLAN ID is usually dropped.
- On transmit, the VLAN tag is removed so an ordinary computer NIC can receive a standard Ethernet frame.

A **trunk** port carries traffic for multiple VLANs between network devices:

- On receive, an untagged frame is assigned the native VLAN (VLAN 1 by default). A tagged frame is allowed only if its VLAN ID is on the port's allowed list.
- On transmit, frames in the native VLAN are sent untagged; frames from other VLANs retain their tag so the peer can identify them.

### VLAN subinterfaces

A VLAN subinterface is a logical interface on one physical interface. The classic use is router-on-a-stick: a Linux host connects to a switch trunk and uses one VLAN subinterface per VLAN to route between them.

Without subinterfaces, a router's physical interface expects ordinary untagged Ethernet frames and usually has only one IP address, so it cannot serve as the gateway for multiple VLANs on a trunk.

Create a temporary VLAN subinterface in Linux with `ip`:

```sh
sudo ip link add link eth0 name eth0.100 type vlan id 100
```

# Layer-3 switches

With a layer-2 switch, inter-VLAN communication typically requires an external router. A layer-3 switch can route between VLANs using switch virtual interfaces (SVIs).

![](../../../assets/2026-01-24-5.png)

For example, PC1 (`10.0.0.2`) wants to reach PC4 (`10.0.1.4`) on another subnet:

1. PC1 sends traffic to its default gateway `10.0.0.1` and ARPs for that gateway's MAC.
2. The switch looks up the SVI MAC in VLAN 1's MAC table and replies. This SVI MAC is statically installed.
3. PC1 sends a frame with its own source MAC, the SVI-1 destination MAC, and the original IP addresses.
4. The switch sees that the destination MAC is SVI-1, removes the Ethernet header, and routes the IP packet.
5. The route selects SVI-2. Because an SVI is virtual, the switch ARPs in VLAN 2 for PC4's MAC.
6. The switch adds a new Ethernet header with SVI-2 as the source MAC and PC4 as the destination MAC, then forwards the frame to PC4.

Thus the layer-3 switch routes the packet across VLANs.

# VPP switch experiment

The software implementation of a virtual switch makes its behavior easier to observe than switch hardware. This experiment follows the [VPP switching tutorial](https://s3-docs.fd.io/vpp/26.02/gettingstarted/progressivevpp/switching.html).

Two hosts on the same subnet are connected through a switch:

![](../../../assets/2026-01-24-6.png)

Configure VPP with `vppctl`:

```sh
set interface state ens161 up
set interface state ens224 up

create bridge-domain 1
set interface l2 bridge ens161 1
set interface l2 bridge ens224 1
```

The hosts could not communicate before starting VPP; after this setup, they could.

![](../../../assets/2026-01-24-7.png)

## A quick look at VPP forwarding

VPP traces show these graph-node paths:

```text
# Unknown destination MAC: flood.
dpdk-input -> ethernet-input -> l2-input -> l2-learn -> l2-fwd -> l2-flood -> l2-output -> ens224-output -> ens224-tx

# Known destination MAC: forward directly.
dpdk-input -> ethernet-input -> l2-input -> l2-learn -> l2-fwd -> l2-output -> ens224-output -> ens161-tx
```

I did not inspect each node's implementation, but noticed that the MAC learning table uses [VPP bihash](https://fd.io/docs/vpp/v2101/gettingstarted/developers/bihash), a lock-free, thread-safe hash table. That means aging entries does not need additional synchronization. Choose the right data structure and the code gets simpler.

This is a basic layer-2 experiment. VPP may also support layer-3 switching: it provides [`bvi create`](https://s3-docs.fd.io/vpp/26.02/cli-reference/clis/clicmd_src_vnet_l2.html#bvi-create) for creating a virtual interface that can join a bridge domain.
