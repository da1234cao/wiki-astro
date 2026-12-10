---
title: "Building a Prometheus Monitoring Dashboard"
date: "2024-10-19 18:04:57"
tags:
  - software
---
# Introduction

References: [Getting started with Prometheus](https://prometheus.io/docs/tutorials/getting_started/) and [installing Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/installation/).

`node_exporter` gathers machine metrics. Prometheus retrieves them over HTTP. Grafana renders them as charts.

# Install and configure on Rocky Linux 9

## Install Prometheus

```sh
dnf search prometheus
dnf install golang-github-prometheus

systemctl status prometheus.service
```

The service unit shows its config location and startup options. The configuration file is `/etc/prometheus/prometheus.yml`. Open port 9090 in a browser to check that Prometheus is running.

## Install node_exporter

```sh
dnf install golang-github-prometheus-node-exporter
systemctl status node_exporter.service
```

Visit `http://<host-ip>:9100/metrics` to check that node_exporter is exposing metrics.

## Install Grafana

```sh
dnf install grafana
systemctl status grafana-server.service
```

Add Prometheus as a data source in Grafana, then create or import a dashboard. The result looks great:

![](../../../assets/2024-10-19.png)

# Appendix: Grafana cannot connect to Prometheus

I got this error when adding Prometheus as a Grafana data source:

```text
Post "http://192.168.38.255:9090/api/v1/query": dial tcp 192.168.38.255:9090: connect: permission denied - There was an error returned querying the Prometheus API.
```

The message says `permission denied`, not `connection refused`; this often means a system security policy blocked the request. The Grafana log showed a failed request to the Prometheus API:

```text
Failed to get prometheus buildinfo: dial tcp 192.168.38.255:9090: connect: permission denied
```

The host was Rocky Linux 9 with SELinux enabled in enforcing mode. Check whether SELinux logged a denial:

```sh
ausearch -m avc -ts recent
```

The AVC record confirmed it: Grafana ran in the `grafana_t` domain and tried to connect to TCP port 9090, labeled `websm_port_t`; the policy did not allow `grafana_t` to connect to that port.

One possible fix is to relabel the port, though this is awkward because the setting lives outside the Prometheus and Grafana configuration:

```sh
# Suggested by AI; not especially elegant.
# semanage port -a -t prometheus_port_t -p tcp 9090
```

Another approach is to enable the SELinux boolean for Grafana's Prometheus access:

```sh
getsebool -a | grep grafana
grafana_can_reverse_proxy --> off
grafana_can_tcp_connect_elasticsearch_port --> off
grafana_can_tcp_connect_mysql_port --> off
grafana_can_tcp_connect_postgresql_port --> off
grafana_can_tcp_connect_prometheus_port --> off

setsebool -P grafana_can_tcp_connect_prometheus_port on
```

I should learn how to package these policy settings cleanly in an installation package.
