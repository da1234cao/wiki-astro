---
title: "dpdk-dumpcap vs. dpdk-pdump"
date: "2026-01-15 16:05:02"
tags:
  - network
---
# Introduction

I recently looked through the implementations of `dpdk-dumpcap` and `dpdk-pdump`; this note summarizes what I found. Capturing packets is a little like putting an elephant in a refrigerator: first open the door, then put it in, then close the door. In packet capture, the steps are:

1. Apply a BPF filter to decide which packets match.
2. Pass matching packets to an application.
3. Save them to a pcap or pcapng file.

# dpdk-dumpcap vs. dpdk-pdump

See the DPDK documentation for [dpdk-dumpcap](https://doc.dpdk.org/guides/tools/dumpcap.html) and the [dpdk-pdump application](https://doc.dpdk.org/guides/tools/pdump.html).

When DPDK takes control of a NIC, tools such as `tcpdump` can no longer capture its traffic: kernel bypass means packets do not pass through the kernel or the hooks used by `tcpdump`. DPDK therefore provides these two capture tools. Their main difference is how they write packets; `dpdk-pdump` also does not provide the BPF feature found in `dpdk-dumpcap`.

Both tools use [DPDK multi-process support](https://doc.dpdk.org/guides-25.11/prog_guide/multi_proc_support.html) to enable capture in the primary process. Capture is implemented with [RX/TX callbacks](https://doc.dpdk.org/guides-25.07/sample_app_ug/rxtx_callbacks.html). The callbacks put captured packets into a ring, and the secondary tool reads them and writes them to disk. `dpdk-dumpcap` constructs [pcapng](https://pcapng.com/) data directly; `dpdk-pdump` uses a vdev to write packets (I have not yet looked into the vdev implementation).

# tcpdump vs. dumpcap

References: the [`tcpdump` manual](https://www.tcpdump.org/manpages/tcpdump.1.html) and Wireshark's guide to [capturing with dumpcap](https://www.wireshark.org/docs/wsug_html_chunked/AppToolsdumpcap.html).

I have not compared their source code, but I suspect they use similar capture mechanisms and differ mainly in how the application stores and analyzes packets:

1. `tcpdump` and `dumpcap` attach BPF filters to suitable kernel hooks.
2. When a packet reaches a hook, the filter decides whether to put it in a buffer.
3. The tool reads packets from the buffer and saves them as pcapng.

`tcpdump` can also analyze packets. `dumpcap` is the capture-only part of Wireshark; Wireshark provides the analysis interface. A common workflow is to capture with `tcpdump` and inspect the file in Wireshark.

# Other notes

Writing raw packets to pcapng from C is inconvenient. [libpcap](https://www.tcpdump.org/manpages/pcap.3pcap.html) supports pcap, but I could not find a C library for pcapng. If needed, one option is to port [DPDK's pcapng library](https://github.com/DPDK/dpdk/tree/main/lib/pcapng).

For C++, [PcapPlusPlus](https://github.com/seladb/PcapPlusPlus) can write pcapng. I have not used it, but its protocol parsing code may be worth studying. DPDK handles fast packet reception; combining it with a good parser could be interesting.
