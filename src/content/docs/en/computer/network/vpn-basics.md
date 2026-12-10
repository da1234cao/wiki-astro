---
title: "VPN Fundamentals"
date: "2025-04-26 20:50:10"
tags:
  - network
---

# Introduction

Reference: [VPN principles and implementation](https://paper.seebug.org/1648/).

TUN and TAP are virtual network devices implemented by software. TAP behaves like an Ethernet device and carries layer-2 frames; TUN behaves like a layer-3 device and carries IP packets. Understanding these interfaces makes many VPN implementations easier to follow, even if you do not build VPN software yourself.

# How a routed VPN works

![VPN packet flow](../../../assets/2025-04-26.png)

Suppose a developer connects to an internal company server. A VPN client creates a TUN device and installs routes for the private network. The kernel routes traffic for that network into the TUN device, where the client reads the inner IP packet. It encapsulates the packet in an outer transport packet and sends it over a real network interface to the VPN server.

The server receives the outer packet, decapsulates it, and writes the inner packet to its own TUN device. The packet then enters the server's IP stack. It can be delivered to a local service or forwarded to another LAN host if IP forwarding is enabled. Replies follow the reverse route into the server's TUN, get encapsulated for transport to the client, and are finally written to the client's TUN. The client's kernel delivers the recovered IP packet to the application.

The tunnel therefore combines two paths: an inner packet routed through a virtual interface and an outer packet carried by the physical network. Routes determine which traffic enters the tunnel; the VPN process handles encapsulation and decapsulation.

# A simple tunnel example

The companion example is adapted from [gregnietsky/simpletun](https://github.com/gregnietsky/simpletun), a small educational TUN/TAP program that transports packets over TCP. It creates `/dev/net/tun`, uses `ioctl(TUNSETIFF)` to attach a virtual interface, and relays data between that file descriptor and a TCP socket. Configure addresses and routes on both ends, then enable forwarding on the server if it must route packets to another network.

The example's own source warns that it has naive algorithms, limited validation, and has not been thoroughly tested. Treat it as a way to understand TUN/TAP mechanics, not as a secure or robust VPN implementation. Real VPNs also need authentication, encryption, replay protection, key management, MTU handling, and careful route/firewall policy.
