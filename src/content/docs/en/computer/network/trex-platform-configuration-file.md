---
title: "TRex Platform Configuration"
date: "2025-04-22 19:25:26"
tags:
  - network
---
# Introduction

In the [TRex hello-world guide](/en/computer/network/trex-hello-world/), we went through the basic startup flow. TRex uses two configuration files:

- **Traffic YAML** describes the traffic model; see [TRex traffic templates](/en/computer/network/trex-traffic-template-configuration/).
- **Platform YAML** describes how TRex should run.

This article summarizes the [official TRex platform YAML documentation](https://trex-tgn.cisco.com/trex/doc/trex_manual.html#_platform_yaml_cfg_argument).

# Platform configuration

Run `./dpdk_setup_ports.py -i` to generate a basic configuration interactively, then edit it as needed.

## Basic settings

```yaml
     - port_limit    : 2    # mandatory
       version       : 2    # mandatory
       interfaces    : ['03:00.0', '03:00.1']   # mandatory
       #dpdk_devargs : ['txq_inline_min=1','txq_inline_max=700'] # optional devargs
       #ext_dpdk_opt: ['--vdev=net_vdev_netvsc0,iface=eth1', '--vdev=net_vdev_netvsc1,iface=eth2']
       #limit_memory    : 1024 # optional
       #rx_desc         : 1024 # optional
       #tx_desc         : 1024 # optional
       c               : 4 # optional
       port_bandwidth_gb : 10 # optional
       port_info       :  # set each MAC address; mandatory
            - default_gw : 1.1.1.1   # port 0
              dest_mac   : '00:00:00:01:00:00' # default_gw or dest_mac is mandatory
              src_mac    : '00:00:00:02:00:00' # optional
              ip         : 2.2.2.2 # optional
              vlan       : 15 # optional
            - dest_mac   : '00:00:00:03:00:00'  # port 1
              src_mac    : '00:00:00:04:00:00'
            - dest_mac   : '00:00:00:05:00:00'  # port 2
              src_mac    : '00:00:00:06:00:00'
            - dest_mac   : [0x0,0x0,0x0,0x7,0x0,0x01] # port 3
              src_mac    : [0x0,0x0,0x0,0x8,0x0,0x02]
```

- `limit_memory` limits packet memory in MB (passed to DPDK as `-m`).
- `port_bandwidth_gb` sets the bandwidth per interface in Gbps. Use 10 for a 10 Gbps interface; for a VM, enter 1. It is used to tune TRex's memory allocation.
- If `dest_mac` is omitted, TRex uses ARP to resolve the MAC for `default_gw`.
- `src_mac` is the source MAC for transmitted packets; by default, the port's MAC is used.
- `ip` is the port's IP address.
- `vlan` tags all traffic sent on the port.

## Platform section

This section is optional. It tunes performance and assigns cores to the correct NUMA node:

```yaml
- version       : 2
  interfaces    : ["03:00.0","03:00.1"]
  port_limit    : 2
  platform:
        master_thread_id  : 0
        latency_thread_id : 5
        dual_if:
             - socket   : 0
               threads  : [1,2,3,4]
```

- `master_thread_id` selects the core for the TRex master thread.
- `latency_thread_id` selects the core used for latency measurement.
- `dual_if` describes each interface pair, in the order given by `interfaces`, and assigns its NUMA socket and traffic-generator threads.
