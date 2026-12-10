---
title: "Introduction to Telegraf"
date: "2025-12-29 17:59:43"
tags:
  - software
---
# Introduction

For maximum packet-processing performance, network software may use kernel-bypass mechanisms such as DPDK; see [DPDK and Kernel Bypass](https://theinternetpapers.com/posts/dpdk-and-kernel-bypass-when-microseconds-matter-more-than-your-sanity.html). One benchmark reports 10–100 million packets per second on modern hardware and latency dropping from tens of microseconds to single-digit microseconds. Another comparison claims DPDK remains 51% faster than a heavily optimized kernel networking stack: [Linux Kernel vs. DPDK](https://talawah.io/blog/linux-kernel-vs-dpdk-http-performance-showdown/).

DPDK pushes one machine hard; then a data center may have hundreds of machines running under load. Monitoring them often involves Prometheus: exporter → Prometheus → Grafana. From a product perspective, DPDK plus cloud-native tools is a natural combination.

Recently I looked at [Telegraf](https://docs.influxdata.com/telegraf/v1/), part of the InfluxDB ecosystem. InfluxDB is similar to Prometheus; see [Prometheus vs. InfluxDB](https://uptrace.dev/comparisons/prometheus-vs-influxdb). This article introduces Telegraf.

# About Telegraf

## Architecture

Telegraf is an agent that collects and sends metrics and events from databases, systems, and IoT sensors.

![](../../../assets/2025-12-29-1.png)

It is plugin-driven and supports four plugin types: inputs, outputs, aggregators, and processors.

![](../../../assets/2025-12-29-2.png)

## Basic usage

### Install Telegraf

See the [installation guide](https://docs.influxdata.com/telegraf/v1/install/). I use Rocky Linux 9:

```sh
cat <<EOF | sudo tee /etc/yum.repos.d/influxdata.repo
[influxdata]
name = InfluxData Repository - Stable
baseurl = https://repos.influxdata.com/stable/\$basearch/main
enabled = 1
gpgcheck = 1
gpgkey = https://repos.influxdata.com/influxdata-archive.key
EOF

dnf install telegraf
```

### A simple configuration

Edit `/etc/telegraf/telegraf.conf`. This example is not especially useful, but illustrates two plugins:

- [PromQL input](https://docs.influxdata.com/telegraf/v1/input-plugins/promql/) reads data from Prometheus.
- [Prometheus output](https://docs.influxdata.com/telegraf/v1/output-plugins/prometheus_client/) exposes the input data through an exporter.

```toml
[[inputs.promql]]
  url = "http://{YOUR_PROMETHEUS_IP}:9090"

  [[inputs.promql.instant]]
    query = "{METRIC}"

[[outputs.prometheus_client]]
  listen = ":9273"
  path = "/metrics"
  metric_version = 2
```

Telegraf already includes many plugins. If they do not meet your needs, you can [integrate external plugins](https://docs.influxdata.com/telegraf/v1/configure_plugins/external_plugins/) or write one; see [`EXTERNAL_PLUGINS.md`](https://github.com/influxdata/telegraf/blob/master/EXTERNAL_PLUGINS.md).

## One more note

AI is much better than I am at writing business-oriented code. I once wrote a Go exporter for another use case; looking back, the quality was not great. Telegraf's [Prometheus output plugin](https://github.com/influxdata/telegraf/tree/master/plugins/outputs/prometheus_client) is clearly better.
