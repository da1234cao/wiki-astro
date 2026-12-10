---
title: "Building an Intranet Tunnel with frp"
date: "2024-09-13 08:58:31"
tags:
  - software
---
# Introduction

I recommend downloading the frp binary directly: [fatedier/frp](https://github.com/fatedier/frp). I do not recommend installing it with Docker using [`snowdreamtech/frps`](https://hub.docker.com/r/snowdreamtech/frps). If the configuration is wrong, troubleshooting inside the container is harder; running the binary directly shows errors immediately.

The setup follows the [frp documentation](https://gofrp.org/zh-cn/).

# Install and configure frp

## Install and configure `frps`

Download the server binary:

```sh
cd /opt/ && mkdir frp && cd frp/
wget https://github.com/fatedier/frp/releases/download/v0.60.0/frp_0.60.0_linux_amd64.tar.gz
tar -zxvf frp_0.60.0_linux_amd64.tar.gz
cp frp_0.60.0_linux_amd64/frps .
```

Create its configuration:

```toml
# /etc/frp/frps.toml
# Listening port
bindPort = 7000
# Dashboard port
webServer.addr = "0.0.0.0"
webServer.port = 7500
# Dashboard credentials
webServer.user = "xxxx"
webServer.password = "xxxxx"

# Authentication
auth.method = "token"
auth.token = "xxxx"
```

Manage the server with systemd:

```ini
# /etc/systemd/system/frps.service
[Unit]
Description = frp server
After = network.target syslog.target
Wants = network.target

[Service]
Type = simple
ExecStart = /opt/frp/frps -c /etc/frp/frps.toml

[Install]
WantedBy = multi-user.target
```

## Install and configure `frpc`

Download the client binary:

```sh
cd /opt/ && mkdir frp && cd frp/
wget https://github.com/fatedier/frp/releases/download/v0.60.0/frp_0.60.0_linux_amd64.tar.gz
tar -zxvf frp_0.60.0_linux_amd64.tar.gz
cp frp_0.60.0_linux_amd64/frpc .
```

Configure a TCP proxy for SSH:

```toml
# /etc/frp/frpc.toml
serverAddr = "xxxx"
serverPort = 7000

auth.method = "token"
auth.token = "xxxxx"

[[proxies]]
name = "ssh"
type = "tcp"
localIP = "127.0.0.1"
localPort = 22
remotePort = xxxx
```

Manage the client with systemd:

```ini
# /etc/systemd/system/frpc.service
[Unit]
Description = frpc server
After = network-online.target syslog.target
Wants = network-online.target

[Service]
Type = simple
ExecStart = /opt/frp/frpc -c /etc/frp/frpc.toml
# DNS lookup failed during startup, so wait for the network to be online.
# You can also restart the service after a failure:
# Restart=on-failure
# RestartSec=10
# StartLimitInterval=30
# StartLimitBurst=5

[Install]
WantedBy = multi-user.target
```
