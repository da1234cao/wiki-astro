---
title: "Understanding strongSwan and IPsec"
date: "2026-12-09 15:20:00"
description: "An overview of strongSwan, IKE, SAs, routing, ESP transport and tunnel modes, and IKEv2 negotiation."
tags:
  - network
---
## Summary

A VPN needs to let networks or hosts communicate across the public internet and keep that communication secure. IPsec (Internet Protocol Security) is a family of protocols at the IP layer that protects IP packets on untrusted networks.

IPsec has two main parts:

- **ESP** (Encapsulating Security Payload) protects packets exchanged between IPsec endpoints.
- **IKEv2** (Internet Key Exchange v2) is the control plane. It authenticates the peers, negotiates keys, and selects the algorithms and traffic rules ESP uses.

Linux XFRM handles the actual ESP packet processing. strongSwan implements the IKEv2 control plane, negotiates and manages IPsec SAs, and configures the ESP data plane through Linux XFRM. The Linux kernel usually encrypts and decrypts ESP packets.

This article introduces strongSwan and IPsec concepts. The hands-on experiment is in a [separate article](/en/computer/network/strongswan-experiment/).

## About strongSwan

Simple software is often usable without much background. For specialized software, understanding its terminology makes the configuration easier to follow. The [official strongSwan introduction](https://docs.strongswan.org/docs/latest/howtos/introduction.html#_host_to_host_configurations) is a good reference.

strongSwan is an open-source IPsec VPN implementation for secure connections between hosts, networks, or remote clients.

### Site-to-site topology

This article focuses on site-to-site VPNs between two networks. strongSwan usually runs on the gateways, so end users do not need to know about it. Remote access VPNs involve additional concerns such as address allocation and NAT.

![topology](../../../assets/2026-12-09-1.png)

As shown above, the `10.1.0.0/16` network behind the Moon gateway can communicate with the `10.2.0.0/16` network behind the Sun gateway. Alice and Bob can then communicate securely. The two sites need different subnets so traffic is routed to the gateways. If both use the same subnet, hosts send ARP requests directly instead of routing traffic through a gateway.

### Terminology

1. **IKE (Internet Key Exchange):** Authenticates peers, negotiates keys, and establishes and maintains security associations. strongSwan supports IKEv1 and IKEv2; IKEv1 is deprecated, so using it for a new product is a poor choice.
2. **SA (Security Association):** The agreed security parameters and state, such as algorithms, keys, and the SPI.
3. **IKE_SA:** The SA protecting IKE control messages between the peers. It protects later key negotiations and the creation or deletion of CHILD_SAs.
4. **CHILD_SA:** The SA that protects IPsec data traffic and specifies how that traffic is encrypted and authenticated.
5. **SP (Security Policy):** Rules that identify traffic requiring IPsec protection and specify how to handle it. An SA describes how to protect traffic; an SP identifies which traffic needs protection.
6. **SPI (Security Parameters Index):** A 32-bit value that identifies an SA. When Linux receives an ESP packet, it uses the SPI in the ESP header to find the SA and its keys and algorithms.

### Authentication methods

strongSwan supports several authentication methods:

| Method | Name | Typical use |
| :--- | :--- | :--- |
| Public key | Public Key Authentication | Certificates identify peers |
| Pre-shared key | PSK Authentication | Both peers share a secret in advance |
| EAP | Extensible Authentication Protocol | Multiple user authentication methods, including username and password |
| XAuth | Extended Authentication | Username/password authentication commonly used with IKEv1 |

I read *The Manga Guide to Cryptography* a while ago and still remember the basics of certificate authentication, so I will not repeat them here; see my [cryptography overview](https://da1234cao.blog.csdn.net/article/details/124182382). I prefer username/password authentication because revoking a departing employee's account is straightforward, though certificates can also be revoked.

### strongSwan's configuration model

There are two configuration systems. They share the `charon` core, while Linux XFRM handles IPsec packet encryption, decryption, and policy matching. In general, use the newer `swanctl` setup:

- `charon` is the daemon that performs IKE negotiation, authentication, and connection management.
- `swanctl` is the administrator's CLI for sending configuration to `charon`, starting connections, and checking status.

![swanctl-vs-ipsec](../../../assets/2026-12-09-2.png)

### Routing

The protected subnets are distinct. If IPsec runs on the default gateway, routing is usually straightforward. A server with multiple interfaces may need extra routing work when IPsec uses a non-default gateway.

After a CHILD_SA is established, strongSwan normally installs routes for the protected subnets in Linux routing table 220 rather than the main table (usually table 254). The following `strongswan.conf` options are enabled by default; check them if routing behaves unexpectedly:

```conf
charon {
    install_routes = yes
    routing_table = 220
    routing_table_prio = 220
}
```

## The IPsec protocol

See the strongSwan [IPsec protocol introduction](https://docs.strongswan.org/docs/latest/howtos/ipsecProtocol.html). IPsec and IKE have several RFCs, which I have not read; the [RFC 6071 roadmap](https://www.rfc-editor.org/info/rfc6071/) is a useful index.

The two core components are IKEv2, which negotiates and maintains SAs, and ESP, which protects the packets.

### ESP (Encapsulating Security Payload)

ESP protects IP packets between IPsec endpoints. Its IP protocol number is 50; it is carried directly over IP and has no TCP or UDP port. ESP supports **transport mode** and **tunnel mode**. The difference is which part of the original packet is protected and whether a new outer IP header is added.

In transport mode, the original IP header remains and ESP is inserted between it and the encrypted payload:

![espTransportModePacket](../../../assets/2026-12-09-3.png)

In tunnel mode, ESP encapsulates the entire original IP packet and adds a new outer IP header:

![espTunnelModePacket](../../../assets/2026-12-09-4.png)

Linux XFRM implements this packet processing, including selecting an SA from the security policy and encapsulating or decapsulating ESP.

### IKEv2 negotiation

IKE authenticates the two endpoints, exchanges keys, creates SAs, and periodically rekeys them. The basic setup sequence is:

- **IKE_SA_INIT:** The peers establish shared key material so later IKE messages can be encrypted.
- **IKE_AUTH:** The peers authenticate each other and usually establish the first CHILD_SA.
- **CREATE_CHILD_SA:** Establish another CHILD_SA or rekey an existing SA.

### NAT Traversal (NAT-T)

ESP uses IP protocol number 50 rather than TCP or UDP, so it has no port. Ordinary NAT (more precisely, PAT) usually creates mappings based on protocol, addresses, and ports. This makes native ESP awkward to carry through NAT.

NAT-T wraps ESP in UDP, allowing NAT devices to track a UDP mapping instead. IKEv2 initially negotiates over UDP port 500. If the peers detect NAT, they use UDP port 4500:

- IKE control messages remain IKEv2, transported over UDP 4500.
- ESP data packets are encapsulated in UDP 4500.

![NAT-T](../../../assets/2026-12-09-5.jpg)

If a client behind NAT has an established tunnel but sends no traffic for several minutes, the NAT router may delete the idle UDP mapping. Packets from the VPN gateway then cannot reach the client. strongSwan periodically sends NAT-T keepalives to refresh the mapping.

strongSwan usually detects NAT automatically and uses NAT-T when needed; without NAT it normally uses native ESP. IKEv2 uses NAT detection by hashing the sender's source address and port and including the hash in an IKE message. The peer compares that hash with one calculated from the packet's actual source address and UDP port. A mismatch means something changed the address or port in transit.

## How strongSwan and XFRM work together

IPsec consists mainly of IKE and ESP. strongSwan implements IKEv2, manages SAs, and configures the XFRM data plane; the Linux kernel normally performs the ESP encryption and decryption.

![strongSwan-and-XFRM](../../../assets/2026-12-09-6.png)

## Appendix

### Why I started learning strongSwan

Last month, I was assigned to investigate a project that used strongSwan and disconnected periodically. The developer who had owned that part of the project had left. Before the trip, I knew almost nothing about strongSwan. After several days of debugging and packet captures, I found the issue: the IKE SA authenticated with certificates over UDP, and the sender's MTU exceeded 1500. Large certificate packets were fragmented by an intermediate router whose fragmentation logic produced bad checksums. strongSwan therefore received invalid messages and reported certificate authentication failures.

I had to learn on the job, so I am documenting the basics now to be better prepared next time.

### Differences among VPNs

Common VPNs include OpenVPN, WireGuard, and strongSwan. I do not develop VPNs and have not spent enough time with them to claim deep expertise.

When I used TUN/TAP interfaces, I learned the [basic VPN model](/en/computer/network/vpn-basics/). OpenVPN follows a similar path: routing sends packets to a TUN/TAP device, the user-space OpenVPN process reads, encrypts, and encapsulates them, then sends them over UDP or TCP through a physical NIC.

I tried deploying WireGuard three years ago, but left the [demo notes](https://github.com/da1234cao/demo-2/blob/laboratory/18-WireGuard-introduce/README.md) mostly empty. I still remember being surprised by how easy it was. WireGuard uses the routing table to direct packets to `wg0`; the Linux kernel module encrypts and wraps them in UDP for transmission through the physical NIC.

strongSwan uses Linux XFRM to match packets against IPsec policies (SPD), select the corresponding CHILD_SA/SAD entry, and encapsulate them with ESP. `charon` manages SA negotiation; the Linux kernel handles most data encryption and decryption.

By traffic path, VPNs can be grouped into two broad types:

- **Policy-based:** Policies determine which traffic is encrypted.
- **Route-based:** Routing sends traffic through a dedicated virtual interface for processing.

strongSwan appears to support route-based setups as well, though I have not explored them yet. If I had to choose a VPN, I would probably choose WireGuard. As one AI summary put it:

> WireGuard appeared later, but its design is simpler. It draws on years of VPN experience and aims to provide a secure VPN with less code and less configuration.

### Reading documentation is much easier now

I can give the official docs to AI and ask it to teach me. I can stop to ask questions whenever something is unclear, and it can quiz me to check whether I understood the material.

Parents sometimes worry about helping their children with homework. A computer and an AI tutor may be enough: ask about anything unclear, and break large questions into smaller ones. It can be cheaper than a human tutor, too.
