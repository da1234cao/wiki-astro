---
title: "A Quick Guide to Ethernet FCS"
date: "2026-09-19 17:25:04"
description: "How Ethernet Frame Check Sequence (FCS) is calculated and checked with Python and Scapy."
tags:
  - network
---

## Introduction

The IPv4, TCP, and UDP checksums cover layer-3 and layer-4 data; see [Computing the Internet Checksum](/en/computer/network/computing-the-internet-checksum/). Ethernet has a separate layer-2 check value defined by IEEE 802.3. In normal captures, the NIC or driver often strips this value, so packet analyzers may not show it.

## Calculating the FCS

The Ethernet frame ends with a four-byte Frame Check Sequence (FCS), a CRC-32 value. The reflected CRC-32/IEEE 802.3 calculation starts at `0xFFFFFFFF`, processes each byte least-significant bit first with polynomial `0xEDB88320`, then XORs the final state with `0xFFFFFFFF`.

```python
def ethernet_fcs(frame):
    crc = 0xFFFFFFFF
    for byte in frame:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ (0xEDB88320 if crc & 1 else 0)
    return (crc ^ 0xFFFFFFFF) & 0xFFFFFFFF
```

On the wire, the four FCS bytes use little-endian byte order. The article's capture example uses a sample pcapng file with included FCS bytes, [download it here](../../../assets/2026-09-19-2-icmp2.ntar). Captures from a live interface may omit FCS, depending on NIC and driver support.

With Scapy, load Ethernet frames, remove the last four bytes when the capture contains an FCS, calculate CRC-32 for the preceding bytes, then compare the result as little-endian bytes with the captured suffix. The code should explicitly know whether FCS is present; otherwise, it may mistakenly treat payload bytes as an FCS. Python's `binascii.crc32()` implements the same CRC variant used here.

This is a quick practical overview. The IEEE 802.3 standard is the authoritative source for frame details and CRC behavior.
