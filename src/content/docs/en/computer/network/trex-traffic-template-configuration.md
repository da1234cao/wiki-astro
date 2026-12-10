---
title: "Configuring TRex Traffic Templates"
date: "2025-04-15 22:10:33"
tags:
  - network
---
# Introduction

In the previous article we got familiar with TRex: [TRex hello world](/en/computer/network/trex-hello-world/). We generated traffic with:

```sh
./t-rex-64 -f cap2/dns.yaml -c 1 -m 1 -d 10000000
```

- `-f <yaml file>` selects the traffic YAML file. It is required in stateful mode.
- `-c <num>` sets the number of threads per interface pair.
- `-m <num>` is the rate multiplier; TRex multiplies each template's CPS rate by this value.
- `-d <num>` sets the test duration in seconds.

This article explains the YAML file, which determines both packet contents and the traffic model.

# Traffic configuration file

## Basic structure

Here is `cap2/dns.yaml`:

```yaml
- duration : 10.0
  generator:
          distribution : "seq"
          clients_start : "16.0.0.1"
          clients_end   : "16.0.1.255"
          servers_start : "48.0.0.1"
          servers_end   : "48.0.0.255"
          clients_per_gb : 201
          min_clients    : 101
          dual_port_mask : "1.0.0.0"
          tcp_aging      : 1
          udp_aging      : 1
  cap_info:
     - name: cap2/dns.pcap
       cps : 1.0
       ipg : 10000
       rtt : 10000
       w   : 1
```

`duration` is the traffic test duration and can be overridden by the command-line `-d` option.

## Packet contents

TRex simulates clients and servers. With the configuration above, it uses packets from `dns.pcap` as templates and replaces the client IP, client port, and server IP; the server port remains unchanged.

- `distribution: seq` assigns IP addresses sequentially; `random` assigns them randomly.
- `clients_start` and `clients_end` set the client address range.
- `servers_start` and `servers_end` set the server address range.
- `clients_per_gb` and `min_clients` are deprecated and unused.
- `dual_port_mask` sets the address offset for each NIC pair. With four NICs (two pairs), pair one might use clients `16.0.0.1–16.0.0.128` and servers `48.0.0.1–48.0.0.128`; pair two uses `17.0.0.129–17.0.0.255` and `49.0.0.129–49.0.0.255`. The total number of clients and servers remains 255, while separate subnets simplify routing.
- `tcp_aging` and `udp_aging` extend socket release times. If socket utilization is high, different flows may otherwise reuse the same socket. I do not have much experience with these; the defaults are usually fine.

These settings generate layer-3 and higher packet fields. The layer-3 addresses come from the configuration, while higher-layer fields come from the pcap template. The client port can vary when multiple clients are used. The `trex_cfg.yaml` file controls how the MAC layer is filled; I have not documented that yet.

## Traffic model

- `name` is the pcap template path, relative to the `t-rex-64` directory or absolute. The pcap should contain one flow.
- `cps` is connections per second. With `-m`, the actual connection rate is `m * cps`.
- `ipg` is the inter-packet gap in microseconds.
- `rtt` should perhaps be set to the same value as `ipg`; I am not sure.
- `w` defaults to 1. I suspect `w=2` sends every packet in the flow twice, but I have not confirmed this.

The rough packet rate is `PPS = m * cps * flow_pkts`. Here `cps` is the number of flows started per second, and each flow uses the same 4-tuple (`client_ip`, `client_port`, `server_ip`, `server_port`). Since we assume the pcap contains one flow, `flow_pkts` is the number of packets in that pcap.

# More information

The official [TRex basic usage guide](https://trex-tgn.cisco.com/trex/doc/trex_manual.html#_basic_usage) has more examples and parameter details. I do not know all the edge cases; my day-to-day use is not very complex.
