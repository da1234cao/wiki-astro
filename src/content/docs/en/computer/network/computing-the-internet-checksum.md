---
title: "Computing the Internet Checksum"
date: "2026-02-19 19:28:42"
tags:
  - network
---

# Introduction

A checksum detects accidental corruption in packet data. IPv4, TCP, and UDP use Internet checksums; application developers rarely see them, but constructing or modifying raw packets requires getting them right. This article covers the arithmetic, which fields are covered, and a small implementation.

# The algorithm

The Internet checksum uses one's-complement addition over 16-bit words. Add the words, wrap any carry out of bit 15 back into the low 16 bits, then invert all bits. For example, `0xF000 + 0x1009` produces a carry: fold it back to get `0x000A`, then complement to `0xFFF5`.

As specified in [RFC 1071](https://datatracker.ietf.org/doc/html/rfc1071), adjacent bytes form a 16-bit word in network byte order. If there is an odd number of bytes, the final byte is paired with a zero byte for calculation. To create a checksum, treat the checksum field as zero, calculate the one's-complement sum, and store its complement. To verify a packet, include the checksum field in the sum; a valid result is all ones (`0xFFFF`).

One's-complement addition is associative and commutative as long as byte pairing is preserved, which allows efficient wider-word accumulation and delayed carry folding. An existing checksum can sometimes be updated incrementally when a field changes, rather than recomputing over the entire packet; see [RFC 1141](https://datatracker.ietf.org/doc/html/rfc1141).

## A byte-oriented C implementation

This implementation pairs bytes in network order and handles a trailing odd byte explicitly:

```c
#include <stddef.h>
#include <stdint.h>

uint16_t internet_checksum(const void *data, size_t length) {
  const uint8_t *p = data;
  uint32_t sum = 0;

  while (length >= 2) {
    sum += ((uint16_t)p[0] << 8) | p[1];
    p += 2;
    length -= 2;
  }
  if (length != 0)
    sum += (uint16_t)p[0] << 8;

  while (sum >> 16)
    sum = (sum & 0xffff) + (sum >> 16);
  return (uint16_t)~sum;
}
```

The checksum field should be zeroed before calling this function to generate a checksum. For verification, include the received field and check that the folded sum is `0xffff`. Optimized implementations may process larger words, but must account for alignment, byte order, and odd-length input. DPDK has readable checksum tests in [`app/test/test_cksum.c`](https://github.com/DPDK/dpdk/blob/main/app/test/test_cksum.c).

# What each protocol covers

## IPv4

The IPv4 checksum covers the IPv4 header only, including options. Routers update it when changing fields such as TTL. A bad header checksum causes the datagram to be discarded. IPv4 does not provide end-to-end data integrity or retransmission by itself. See [RFC 791](https://datatracker.ietf.org/doc/html/rfc791).

## IPv6

IPv6 has no IP-header checksum. Upper-layer protocols still have their own checksums. See [RFC 8200](https://datatracker.ietf.org/doc/html/rfc8200).

## TCP and UDP

TCP and UDP checksums cover a pseudo-header plus the TCP/UDP header and payload. The pseudo-header includes source and destination IP addresses, the transport protocol number (or IPv6 next-header value), and transport length. This detects misdelivery to the wrong IP endpoints in addition to corruption in the segment. See [RFC 9293](https://datatracker.ietf.org/doc/html/rfc9293) and [RFC 768](https://datatracker.ietf.org/doc/html/rfc768).

For IPv4, the pseudo-header contains two 32-bit addresses, a zero byte, the protocol number, and the 16-bit TCP/UDP length. IPv6 uses 128-bit source and destination addresses, a 32-bit upper-layer length, three zero bytes, and the next-header value. An IPv6 UDP checksum is normally mandatory; a computed zero is transmitted as `0xFFFF`.

# Implementations and further reading

DPDK provides reference code and tests. I originally tried to have an AI generate a checksum routine, but the result was incorrect, so I had to review the arithmetic myself. Checksum code deserves tests for odd and even lengths, pseudo-header construction, and byte order, and should be exercised on every supported architecture.
