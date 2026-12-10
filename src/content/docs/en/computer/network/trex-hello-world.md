---
title: "TRex Hello World: Generating Traffic for testpmd"
date: "2025-04-13 11:30:55"
tags:
  - network
---

# Introduction

When developing network code, it is useful to keep traffic flowing and validate changes as they are made. TRex is a low-cost traffic generator. This note uses DPDK `testpmd` in layer-2 I/O forwarding mode as the device under test (DUT), then sends traffic from TRex. The lab ran in VMware; it was convenient to attach more virtual NICs than in VirtualBox.

Reference: [TRex tutorial](https://gy23333.github.io/2024/08/23/TRex-%E6%95%99%E7%A8%8B/) and the [testpmd forwarding guide](https://doc.dpdk.org/guides/testpmd_app_ug/testpmd_funcs.html#port-attach).

## Prepare testpmd

Clone and build DPDK, reserve huge pages, and inspect the virtual interfaces. The original lab used 2 MiB pages with 1 GiB reserved:

```sh
git clone --depth 1 https://github.com/DPDK/dpdk.git
cd dpdk
meson setup -Dcpu_instruction_set=corei7 -Dbuildtype=debug -Dexamples=all build
ninja -C build
cd usertools
sudo ./dpdk-hugepages.py -p 2048k --setup 1G
./dpdk-hugepages.py -s
```

Bind two test interfaces to `vfio-pci` (the VMware example used `--noiommu-mode`):

```sh
sudo modprobe vfio-pci
sudo ./dpdk-devbind.py --bind=vfio-pci ens161 --noiommu-mode
sudo ./dpdk-devbind.py --bind=vfio-pci ens193 --noiommu-mode
```

Start `testpmd`, select I/O forwarding, and check the port MAC addresses:

```text
./dpdk-testpmd -- -i
testpmd> set fwd io
testpmd> show port stats all
```

I/O forwarding does not inspect packet contents; it forwards frames as-is, which keeps the example simple and fast.

## Configure TRex and send traffic

Download the TRex release for x86, then run its interactive port setup utility to generate `/etc/trex_cfg.yaml`. Choose an even number of interfaces. The stateful mode pairs them as client/server ports. The sample leaves each port's destination MAC set to its paired loopback interface; this is appropriate for the I/O forwarding setup because `testpmd` does not examine the packet headers.

Run TRex with a traffic profile, one CPU, multiplier 1, and a duration:

```sh
sudo ./t-rex-64 -f cap2/dns.yaml -c 1 -m 1 -d 10000000
```

Here, DUT means Device Under Test: the system running `testpmd`. Keep in mind that TRex support and available binaries depend on the host architecture and release.
