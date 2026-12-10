---
title: "Introduction to DHCPv4"
date: "2026-05-30 17:47:33"
tags:
  - network
---

## Introduction

I recently reviewed code for a DHCP server. To understand the implementation, I used AI to work through the relevant RFCs:

- [RFC 2131: Dynamic Host Configuration Protocol](https://datatracker.ietf.org/doc/html/rfc2131)
- [RFC 2132: DHCP Options and BOOTP Vendor Extensions](https://datatracker.ietf.org/doc/html/rfc2132)
- [H3C DHCP technology overview](https://www.h3c.com/cn/d_200802/333443_473262_0.htm)
- [insomniacslk/dhcp](https://github.com/insomniacslk/dhcp), a Go DHCPv4/v6 packet library, client, and server

## RFC 2131: DHCP

### What DHCP does

Dynamic Host Configuration Protocol (DHCP) is a UDP/IP client-server protocol that provides hosts with the configuration they need to use an IP network: an address, subnet mask, default gateway, DNS servers, and other options. A server manages a pool of addresses and configuration data; a client broadcasts when it joins the network and receives an offer without per-host manual setup.

DHCP supports three allocation strategies:

- **Automatic allocation:** assign a permanent address to a client.
- **Dynamic allocation:** lease an address for a limited period so it can later be reclaimed and reused. This is DHCP's central improvement over BOOTP.
- **Manual allocation:** an administrator chooses the address, and DHCP communicates it to the client.

DHCP extends BOOTP and retains its message format, UDP transport, and relay model, while adding lease-based reuse and a richer configuration exchange.

### Message structure and exchange

DHCP reuses the fixed BOOTP header followed by a variable-length options area. The header carries fields such as the operation (`op`), hardware type and address length, transaction ID (`xid`), client flags, client address (`ciaddr`), offered address (`yiaddr`), server address (`siaddr`), relay address (`giaddr`), client hardware address (`chaddr`), and the magic cookie that marks the options.

The familiar initial exchange is **DORA**:

1. **Discover:** a client without an address broadcasts a search for servers.
2. **Offer:** one or more servers offer an address and configuration.
3. **Request:** the client broadcasts which offer it selected.
4. **ACK:** the selected server confirms the lease and options.

The transaction ID associates replies with the request. A client can later renew a lease with a unicast request to its server and, when necessary, rebroadcast to find a server. DHCP also defines NAK, release, and decline behavior for failures, shutdown, and address conflicts.

The `OFFER`/`ACK` response can be broadcast or unicast depending on the client's broadcast flag. A client that cannot receive unicast before configuring its address asks the server to broadcast. With multiple servers, the client collects offers and broadcasts a `REQUEST` identifying the selected server; the other servers can then release their tentative offers. The request is what makes server selection explicit.

A client that remembers a previous address can skip discovery and send a `REQUEST` containing option 50 (Requested IP Address). If the server accepts the address, it replies with `ACK`; if the address is no longer valid for the client or subnet, it replies with `NAK`, and the client starts again.

### Lease state and retransmission

The client moves through states as the lease changes:

| State | Typical action |
| --- | --- |
| `INIT` | Broadcast `DISCOVER` when there is no usable address. |
| `SELECTING` | Collect `OFFER`s, choose one, and send `REQUEST`. |
| `REQUESTING` | Wait for the selected server's `ACK` or `NAK`. |
| `BOUND` | Use the address until a renewal timer expires. |
| `RENEWING` | At T1, normally half the lease, unicast `REQUEST` to the original server. |
| `REBINDING` | At T2, normally 87.5% of the lease, broadcast `REQUEST` to any available server. |

If no server acknowledges before the lease expires, the client must stop using the address and return to `INIT`. It can send `RELEASE` when it no longer needs the address; this is best-effort and does not require a reply. A client that already has an address but needs only configuration options can send `INFORM`; the server responds with an `ACK` containing parameters without allocating an address or lease.

DHCP runs over UDP, so the client implements retransmission itself. RFC 2131 describes randomized exponential backoff: the initial timeout is about four seconds, later timeouts double up to a 64-second maximum, and a small random jitter helps prevent many clients from retrying together. An initial `DISCOVER` may use a shorter first timeout to speed up connection.

On `DISCOVER`, a server can prefer the client's current binding, then a still-free prior binding, then a requested address if available, and finally a new address from its pool. The server also combines configuration defaults and client-, class-, and subnet-specific settings when constructing an offer.

In one environment where I worked, every workstation was assigned a static IP. A DHCP MAC allowlist or an authentication-based access policy would be easier to manage, though virtual NICs still need to be accounted for.

## RFC 2132: options

Options extend the base message with configuration values. Most use a type-length-value encoding: a one-byte option code, a length, and the value bytes. The end marker terminates the option list; padding can align data. Important options include subnet mask, router, DNS servers, host name, domain name, requested IP address, lease time, message type, server identifier, renewal and rebinding timers, and parameter request list.

The message-type option distinguishes Discover, Offer, Request, Decline, ACK, NAK, Release, and Inform. The server identifier lets a client select an offer when multiple DHCP servers respond.

RFC 2132 defines more than sixty options. Other useful examples include host name (12), requested IP address (50), lease time (51), message type (53), server identifier (54), parameter request list (55), renewal/rebinding timers (58/59), and client identifier (61). Multi-byte values are sent in network byte order.

Two less common mechanisms are worth recognizing. Option Overload (52) allows the fixed `sname` and `file` fields to carry additional options when the main option area is full. Vendor-specific information uses option 60 to identify a vendor class and option 43 to carry vendor-defined data.

## DHCP relay

A DHCP broadcast normally stays within its local broadcast domain. A relay agent lets clients use a DHCP server on another subnet. The relay receives the client's broadcast, fills in `giaddr` with the address of the client-facing relay interface, and forwards the request to a server. The server uses that address to choose a suitable pool and sends its reply back to the relay, which delivers it to the client. Relay agents may also add option 82 information identifying the circuit or access device.

DHCP is a compact example of the protocol pattern: define a wire format, then define a stateful exchange that both endpoints follow. RFC 2131 and RFC 2132 remain the detailed references for edge cases and option encodings.

Without first studying existing server implementations, building a complete DHCP server from scratch is difficult: the option set is large, and there is no single standard tool that validates every behavior and performance characteristic. A small DHCPv4 server for a narrow use case is much more manageable and can be improved iteratively. For user-space packet applications, a protocol library is usually safer than manually filling each packet byte in C or C++.
