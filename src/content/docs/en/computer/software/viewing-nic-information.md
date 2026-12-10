---
title: "Inspecting Network Interface Information"
date: "2024-11-10 21:55:00"
tags:
  - linux
---

# Summary

When bringing a machine into a networking development environment, it helps to identify its interfaces, hardware vendor and model, driver, link speed, PCI address, and NUMA node.

| What to inspect | Command |
| --- | --- |
| Interfaces and addresses | `ip a` |
| Driver, firmware, and PCI address for one interface | `ethtool -i <device>` |
| Interface names mapped to PCI addresses | `lshw -c network -businfo` |
| Vendor, product, and reported capacity | `lshw -c network` |
| NUMA node and PCI capabilities | `lspci -vvv -s <slot>` |

# Useful networking commands

## ip

`ip a` lists interfaces. To inspect one interface, use `ip address show <device>`:

```text
6: enp1s0f0np0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc mq state UP group default qlen 1000
    link/ether 10:70:fd:2b:df:68 brd ff:ff:ff:ff:ff:ff
```

The leading number is the interface index. The flags show that broadcast and multicast are supported, the interface is administratively up, and the lower layer has carrier. `mtu 1500` is the maximum layer-3 packet size; `qdisc mq` indicates a multiqueue queuing discipline. `qlen` is the transmit queue length.

The interface name is assigned by the system; `en` identifies Ethernet and the remaining components generally encode the device's physical location. `LOWER_UP` is especially useful during machine setup because it indicates that the physical link has carrier. `state UP` reports the operational state, while the `UP` flag indicates the interface has been administratively enabled.

## nmcli

`nmcli` is primarily useful for managing NetworkManager connections, but `nmcli device status` is also a quick way to see which interfaces are connected or disconnected. See [Configuring a static IP on Linux](/en/computer/software/configuring-a-static-ip-on-linux/) for examples.

## lshw

`lshw -C network` displays hardware details for network devices. To focus on one interface, filter the output:

```sh
sudo lshw -C network | grep -C 9 enp1s0f0np0
```

Typical fields include the product and vendor, PCI bus address, logical interface name, capacity, supported link modes, active driver and version, firmware, and link state. Some systems may show fields that are not meaningful for a network adapter; interpret the output in the context of the hardware.

For example, a BlueField-2 entry may report `product` as an integrated ConnectX-6 Dx controller, `vendor` as Mellanox, `bus info` as `pci@0000:01:00.0`, `capacity` as `40Gbit/s`, and `driver` as `mlx5_core`. The `capabilities` list describes PCIe, MSI-X, power management, Ethernet, fiber, supported link modes, and auto-negotiation. The `configuration` line reports the active driver and version, firmware, duplex mode, and link state. `resources` lists assigned memory ranges and interrupts.

`lshw` can also print unusual fields such as `/dev/fb0`, display mode, or resolution for some hardware. These are properties reported by the device or its driver and may not describe ordinary NIC behavior. Treat the output as a hardware inventory, and confirm anything surprising with `ethtool` or `lspci`.

## lspci and ethtool

List Ethernet controllers and find an interface's PCI address and driver:

```sh
lspci | grep -i ethernet
ethtool -i enp1s0f0np0
```

`ethtool -i` reports the driver, driver version, firmware version, and `bus-info`, for example `0000:01:00.0`. Pass that PCI slot to `lspci` for detailed information:

```sh
lspci -vvv -s 01:00.0
```

The verbose output includes the NUMA node, PCIe link speed and width, memory regions, interrupts, and device capabilities. These commands together make it possible to connect an operating-system interface name with the underlying adapter and its resources.

In the example output, `lspci -vvv -s 01:00.0` identifies a Mellanox MT42822 BlueField-2 controller, reports NUMA node 0, shows its memory BARs and IRQ, and lists PCIe link capability and status. `ethtool -i` complements this with the network driver's name and version, firmware version, and PCI `bus-info`. Together, the commands answer both “which interface is this?” and “what hardware and driver back it?”

For driver details, the output may look like:

```text
driver: mlx5_core
version: 5.14.0-427.42.1.el9_4.aarch64
firmware-version: 24.41.1000 (MT_0000000375)
bus-info: 0000:01:00.0
supports-statistics: yes
supports-test: yes
supports-eeprom-access: no
```

`ethtool <device>` without `-i` displays link settings and other interface details; `ethtool -i` specifically reports driver and firmware information.
