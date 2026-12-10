---
title: "Packet Storage Format When Using the DPDK Plugin in VPP"
date: "2025-02-11 21:57:00"
tags:
  - dpdk
  - vpp
---
As shown in the diagrams below, the details can be found in the source code. Pay particular attention to these functions:

- `VLIB_BUFFER_SET_EXT_HDR_SIZE`: `vlib_buffer_pool_create` adds extra space before the `vlib_buffer_t` structure.
- `dpdk_process_rx_burst`: converts `rte_mbuf` into `vlib_buffer_t`. Because the data stays at the same memory location, no copy is needed and the overhead is low.

![](../../../assets/2025-02-11-1.png)

![](../../../assets/2025-02-11-2.png)

This design has a useful property: in C, pointers let us manipulate memory while hiding the parts that should not be exposed.
