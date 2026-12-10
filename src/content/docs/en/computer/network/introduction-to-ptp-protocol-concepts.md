---
title: "Introduction to PTP Concepts"
description: "An introduction to Precision Time Protocol in time-sensitive networks, including clock roles, BMCA, messages, and gPTP."
tags:
  - network
  - ptp
  - tsn
date: 2026-08-15
---

## Time-sensitive networking

Ordinary Ethernet is best effort: frames queue at switches and may be delayed or dropped during congestion. Motion control, robotics, and industrial networks instead need bounded latency and low jitter. Time-Sensitive Networking (TSN) extends Ethernet with a common time base, traffic scheduling and shaping, and redundancy for critical flows.

[IEEE 1588-2019](https://standards.ieee.org/ieee/1588/6825/) defines the Precision Time Protocol (PTP), which synchronizes clocks by exchanging timestamped messages. This article is a conceptual overview; packet-level details can wait until there is a need to implement or debug PTP directly.

## PTP fundamentals

PTP selects a grandmaster clock. Other clocks exchange messages with it and adjust their local clocks. In the common end-to-end (E2E) method, the master sends a `Sync` at time `t1`; the slave records its arrival as `t2`. A `Follow_Up` can carry the precise `t1` timestamp when two-step operation is used. The slave sends `Delay_Req` at `t3`; the master records its arrival as `t4` and returns it in `Delay_Resp`.

Assuming forward and reverse path delays are symmetric, the slave estimates:

```text
delay  = ((t4 - t1) - (t3 - t2)) / 2
offset = t2 - t1 - delay
```

It then corrects its clock by the estimated offset. Accurate deployments therefore depend on good timestamps and reasonably symmetric paths.

### Clock roles

- **Ordinary clock (OC):** An endpoint with one PTP port. It acts as either master or slave on that port.
- **Boundary clock (BC):** A device with multiple PTP ports. It synchronizes one port to an upstream master and generates fresh synchronization messages on downstream ports.
- **Transparent clock (TC):** Forwards PTP messages and adds the time spent inside the device to the message's `correctionField`; it does not become a master or slave.

The **grandmaster** is a role selected by the Best Master Clock Algorithm (BMCA), not a separate clock type.

### BMCA and grandmaster selection

Each port advertises clock quality in `Announce` messages. BMCA compares the datasets in order, generally preferring lower values for `priority1`, `clockClass`, `clockAccuracy`, `offsetScaledLogVariance`, `priority2`, and `stepsRemoved`. A final clock identity comparison breaks ties. Administrators can influence selection with priorities; otherwise, clock quality and distance from the source guide the choice.

Ports time out and re-elect if announcements stop. Boundary clocks increment `stepsRemoved` as they propagate the source. Slave-only clocks cannot become grandmasters. Each PTP domain performs its own election.

### PTP message transport

PTP can be carried directly over Ethernet (EtherType `0x88F7`, possibly with VLAN tags) or over UDP/IP. UDP event messages use destination port 319, while general messages use port 320.

### E2E and peer-delay measurement

E2E measures the full path between slave and master using `Delay_Req` and `Delay_Resp`. Peer delay (P2P) measures each individual link between adjacent ports with `Pdelay_Req`, `Pdelay_Resp`, and `Pdelay_Resp_Follow_Up`. Pdelay uses a reserved link-local multicast destination and is not forwarded by bridges. Transparent clocks can account for their residence time in the correction field.

## gPTP

Generalized PTP (gPTP), specified by IEEE 802.1AS, is the PTP profile used by TSN and bridged Ethernet. It synchronizes hop by hop: each time-aware bridge follows its upstream port and regenerates synchronization for downstream ports. Each link measures its own delay with peer delay.

gPTP uses a constrained message set and default timing parameters to support plug-and-play operation. It uses a specialized BMCA and relies on hardware timestamps from the network interface's PHC for TSN-grade precision. In this design, bridges act as boundary clocks, so each hop re-synchronizes rather than forwarding accumulated timing error end to end.

## Further reading

- [IEEE 1588 overview](https://docs.nxp.com/bundle/AN12149/page/topics/ieee_1588_basic_overview.html)
- [PTP configuration overview (H3C)](https://www.h3c.com/cn/d_202304/1838002_30005_0.htm)
- [Huawei packet format reference](https://support.huawei.com/enterprise/zh/doc/EDOC1100174722/7631975b)
