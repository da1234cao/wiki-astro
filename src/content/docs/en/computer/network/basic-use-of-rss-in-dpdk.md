---
title: "A Basic Introduction to RSS in DPDK"
date: "2026-01-16 16:07:19"
tags:
  - network
---
# What is RSS?

RSS (Receive Side Scaling) distributes receive processing across multiple CPUs. The diagram below is from the [DPDK Toeplitz Hash Library guide](https://doc.dpdk.org/guides-25.11/prog_guide/toeplitz_hash_lib.html).

![](../../../assets/2026-01-16.png)

1. The NIC extracts packet fields, such as a 4-tuple `{src_ip, dst_ip, src_port, dst_port}` or a 2-tuple `{src_ip, dst_ip}`.
2. It hashes those fields with a key.
3. The least significant bits index the RSS redirection table (ReTa).
4. ReTa contains a repeating list of queue IDs.
5. The NIC places the packet into the selected queue.
6. CPUs read packets from their assigned queues. Avoid having several CPUs consume the same queue; one CPU may consume multiple queues.

See also [Microsoft's RSS overview](https://learn.microsoft.com/en-us/windows-hardware/drivers/network/introduction-to-receive-side-scaling) and [Linux network scaling documentation](https://www.kernel.org/doc/Documentation/networking/scaling.txt).

# Why use RSS?

RSS improves throughput. If multiple CPUs share one queue, they need synchronization. A fast NIC can also produce more traffic than one CPU can process. Multiple queues are therefore useful, but traffic must be balanced across them. Packets from the same flow should still reach the same queue and CPU.

For example, a stateful firewall creates a connection entry on TCP SYN and removes it on TCP FIN. If all CPUs share one connection table, it may need RCU. Some systems instead keep per-thread tables; then packets in one flow must always reach the same CPU. A Toeplitz hash provides the same hash for packets in the same flow. I will not explain the math; my linear algebra is too rusty.

# Configure RSS in DPDK

RSS runs in the NIC driver, so applications generally use the DPDK API rather than implement it. The rough steps are to enable multiple receive queues, select packet fields for the hash input, and choose a hash function supported by the NIC.

```c
static struct rte_eth_conf port_conf_default = {
    .rxmode = { .mq_mode = RTE_ETH_MQ_RX_NONE },
    .txmode = { .mq_mode = RTE_ETH_MQ_TX_NONE },
};

port_conf = port_conf_default;

// Always enable RSS.
uint64_t rss_hf = RTE_ETH_RSS_LEVEL_INNERMOST | RTE_ETH_RSS_IP |
                  RTE_ETH_RSS_TCP | RTE_ETH_RSS_UDP;

port_conf.rxmode.mq_mode = RTE_ETH_MQ_RX_RSS;
port_conf.rx_adv_conf.rss_conf.rss_hf =
    rss_hf & port_info.flow_type_rss_offloads;

// Fall back to what the NIC supports.
if (port_conf.rx_adv_conf.rss_conf.rss_hf != rss_hf) {
  LOG_WARNING << "Port " << dev.port_id
              << " modified RSS hash function based on hardware support, requested:"
              << rss_hf
              << " supported (as default):" << port_info.flow_type_rss_offloads;
  port_conf.rx_adv_conf.rss_conf.rss_hf = port_info.flow_type_rss_offloads;
}

// Symmetric flows should be assigned to the same CPU.
// See drivers/net/sfc/sfc.c:default_rss_key
// port_conf.rx_adv_conf.rss_conf.algorithm =
//     RTE_ETH_HASH_FUNCTION_SYMMETRIC_TOEPLITZ_SORT;
```

See [this DPDK RSS tutorial](https://zhuanlan.zhihu.com/p/1926947818972622879).

# Why does RSS seem not to work in VMware?

I tested DPDK RSS in VMware. NIC xstats showed all packets arriving on queue 0. The [VMXNET3 PMD documentation](https://doc.dpdk.org/guides-25.03/nics/vmxnet3.html) says it supports RSS, so I checked with `testpmd`:

```text
./dpdk-prefix/bin/dpdk-testpmd -- -i --rxq=4 --txq=4 --enable-rss

testpmd> set nbcore 4
testpmd> set fwd io
testpmd> start
io packet forwarding - ports=2 - cores=4 - streams=8 - NUMA support enabled, MP allocation mode: native

testpmd> port config all rss ipv4
Configuration of RSS hash at ethernet port 0 failed with error (95): Operation not supported.
Configuration of RSS hash at ethernet port 1 failed with error (95): Operation not supported

testpmd> show port info 0
...
Supported RSS offload flow types:
  ipv4  ipv4-tcp  ipv6  ipv6-tcp
...
```

The VMXNET3 NIC reports support for IPv4, TCP/IPv4, IPv6, and TCP/IPv6 RSS, yet setting RSS fails with “Operation not supported.” Something is odd here; I will leave it for now.
