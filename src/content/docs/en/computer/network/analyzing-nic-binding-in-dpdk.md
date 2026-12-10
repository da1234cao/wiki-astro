---
title: "Analyzing NIC Binding in DPDK"
date: "2026-01-08 13:58:24"
tags:
  - network
---

# Introduction

DPDK provides the [`dpdk-devbind` utility](https://doc.dpdk.org/guides/tools/devbind.html) to bind and unbind devices. VPP can also bind devices automatically during startup. These notes trace the PCIe and Linux driver pieces behind that process.

# PCIe background

PCI Express (PCIe) is a high-speed serial interconnect used by devices such as NICs, GPUs, and NVMe drives. Linux identifies a device by its domain:bus:device.function address, for example `0000:03:00.0`. PCIe generations define link data rates; the negotiated speed and width determine the available bandwidth. A PCIe topology has a Root Complex connected to endpoints, sometimes through PCIe switches.

![PCIe slot](../../../assets/2026-01-08-1.png)

![PCIe topology](../../../assets/2026-01-08-2.png)

### PCIe bandwidth and topology

Theoretical full-duplex bandwidth depends on generation, lane count, and line encoding. The following approximate values help explain why a high-speed NIC can be limited by the slot it is installed in:

| PCIe generation | Signaling rate | Approximate x1 bandwidth | Approximate x16 bandwidth |
| --- | ---: | ---: | ---: |
| 1.0 | 2.5 GT/s | 0.5 GB/s | 8 GB/s |
| 2.0 | 5.0 GT/s | 1 GB/s | 16 GB/s |
| 3.0 | 8.0 GT/s | 2 GB/s | 32 GB/s |
| 4.0 | 16.0 GT/s | 4 GB/s | 64 GB/s |
| 5.0 | 32.0 GT/s | 8 GB/s | 128 GB/s |
| 6.0 | 64.0 GT/s | 16 GB/s | 256 GB/s |
| 7.0 | 128.0 GT/s | 32 GB/s | 512 GB/s |

`GT/s` is the raw signaling rate; usable bytes per second are lower because of encoding and protocol overhead. PCIe 1.x/2.x use 8b/10b encoding, while later generations use more efficient encoding schemes. A link's total bandwidth scales with its lane count (`x1`, `x4`, `x8`, `x16`). A device and slot negotiate the highest generation and width both support, so the negotiated `LnkSta` can be below the NIC's maximum `LnkCap`.

This can matter in practice: a 400 Gb/s ConnectX-7 inserted into a PCIe 4.0 slot may not reach line rate even if the Ethernet link itself is fast enough. Check `lspci -vvv` and compare the device's capability with the negotiated link status before spending days investigating packet processing.

A PCIe fabric is a hierarchy of point-to-point links. The Root Complex connects the CPU and memory subsystem to PCIe devices. An Endpoint, such as a NIC plugged into a slot, originates or completes PCIe transactions. A PCIe switch forwards transactions between upstream and downstream ports and can build larger topologies. A PCIe-to-PCI/PCI-X bridge provides compatibility with older devices.

## DMA, IOMMU, and vfio-pci

NICs use Direct Memory Access (DMA) to move packet data between the device and host memory without copying every byte through the CPU. An IOMMU maps device-visible addresses to memory pages and isolates DMA. The `vfio-pci` driver exposes a device to a user-space process while using IOMMU protection. DPDK's userspace drivers can then manage queues and packet buffers directly.

Some virtual machines lack IOMMU support. Linux can expose an unsafe no-IOMMU mode, but that removes DMA isolation; it should only be used in a controlled lab. `/sys/class/iommu` is one place to check for available IOMMU devices.

In a traditional system, the CPU's MMU translates virtual addresses used by software. A high-speed NIC can issue DMA requests directly to memory, so an IOMMU provides a corresponding translation and isolation boundary for device-visible addresses. The NIC writes received data into memory buffers; a user-space poll-mode driver can process descriptors that reference those buffers. In a DPDK setup, packet buffers commonly come from hugepage-backed mempools, which enables a zero-copy data path between the device and application.

`vfio-pci` is the kernel interface that gives a user-space process controlled access to a PCI device. With an IOMMU, it can map the application's memory for DMA while isolating the device. The exact internal mechanics are more involved, but this is the connection between PCIe DMA, IOMMU protection, and direct packet access.

# Inspect PCIe devices

Useful commands include:

```sh
lshw -c network -businfo
lspci -nn
lspci -vvv -s 03:00.0
```

The sysfs device directory, such as `/sys/bus/pci/devices/0000:03:00.0`, exposes the device's configuration, vendor and device IDs, resource regions, current driver link, and negotiated link information. `config` contains the raw PCI configuration space; other files provide parsed attributes.

For example, `lshw -c network -businfo` connects a PCI address with its Linux interface name. An interface name may be absent when the device is bound to a user-space driver and no longer managed by the regular kernel NIC driver. In `lspci -nn`, the bracketed IDs identify the vendor and device. In verbose output, `LnkCap` is the maximum link capability and `LnkSta` is the current negotiated speed and width; the NUMA node is useful when pinning worker threads and memory near the NIC.

# Bind a device to vfio-pci

Load the driver, then use the PCI sysfs interface. On a lab system without IOMMU, the unsafe mode may be enabled explicitly:

```sh
sudo modprobe vfio-pci
```

The key steps for device `0000:0c:00.0` are setting `driver_override`, unbinding the current driver, binding to `vfio-pci`, and clearing the override:

```sh
dev=0000:0c:00.0
echo vfio-pci | sudo tee /sys/bus/pci/devices/$dev/driver_override
echo $dev | sudo tee /sys/bus/pci/devices/$dev/driver/unbind
echo $dev | sudo tee /sys/bus/pci/drivers/vfio-pci/bind
echo | sudo tee /sys/bus/pci/devices/$dev/driver_override
lspci -s "$dev" -vvv
```

`driver_override` changes which driver may bind; it does not itself unbind the current driver, load the new module, or perform the bind. It accepts one driver name and is cleared by writing an empty value. The override does not persist across reboot.

# How DPDK and VPP use binding

The DPDK script and VPP's C code follow the same underlying sysfs process, with extra validation and policy. They check that the PCI address exists and refers to a network device so they can report useful errors. A manual DPDK workflow lets the operator choose the driver; VPP must decide whether a device needs vfio at all. Some adapters, including NVIDIA/Mellanox `mlx5`, use a bifurcated driver whose kernel and DPDK PMD can coexist, so they should not be indiscriminately rebound to `vfio-pci`.

When automating binding, also account for interfaces that are already up and for devices whose driver model does not require exclusive ownership. See the DPDK [Linux driver guide](https://doc.dpdk.org/guides/linux_gsg/linux_drivers.html#bifurcated-driver) for the bifurcated-driver model.

An interface that is already up may be carrying SSH or other management traffic, so automatically unbinding it can disconnect the host. Conversely, a device that was claimed by a kernel driver early during boot may need to be rebound for a DPDK/VPP process to start. There is no universal choice: the application must balance safe handling of active interfaces with predictable startup. The DPDK utility leaves the decision explicit, while VPP's automatic path has to make it in code. If `vfio-pci` is unavailable, older setups may fall back to `igb_uio`; that fallback also adds compatibility and error-handling paths.

For a stable hardware fleet, binding can be integrated into the application. For unknown hardware and deployment conditions, keeping it as a separate command-line tool makes the operation easier to inspect and recover. The sample binding implementation in the original notes was AI-assisted and had not been validated in production.
