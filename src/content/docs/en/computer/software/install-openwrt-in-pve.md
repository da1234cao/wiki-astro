---
title: "Installing OpenWrt in PVE"
date: "2026-09-20 21:40:40"
description: "Installing OpenWrt in a PVE VM, configuring OpenClash, and using it as the gateway for other VMs."
tags:
  - software
---
## Introduction

I bought a [mini PC](/en/life/buying-and-setting-up-a-mini-pc/) and installed PVE on it while I was between jobs. I had been paying $10 a month for a Vultr server, so I cancelled it to save money. Some services now run on the mini PC. Cloudflare Tunnel exposes them externally, and OpenResty on 1Panel reverse-proxies them on the local network.

Some PVE virtual machines are for code development. They need Codex, which requires a proxy connection. I did not want to install proxy software on each VM or buy a better router and flash custom firmware. Instead, I installed an OpenWrt VM, added OpenClash, and pointed the other VMs' default gateways at OpenWrt.

## Install and configure OpenWrt

For installation, see this [PVE and OpenWrt walkthrough](https://www.bilibili.com/video/BV1ri421Y7MM/). To change the package mirror, see the [Tsinghua OpenWrt mirror guide](https://mirrors.tuna.tsinghua.edu.cn/help/openwrt/).

### Configuration

Install the Argon theme:

```sh
wget -O luci-theme-argon.apk https://github.com/jerrykuku/luci-theme-argon/releases/download/v2.4.7/luci-theme-argon-2.4.7-r1.apk

wget -O luci-app-argon-config.apk https://github.com/jerrykuku/luci-theme-argon/releases/download/v2.4.7/luci-app-argon-config-2.4.7-r1.apk

apk add --allow-untrusted ./luci-theme-argon.apk ./luci-app-argon-config.apk
```

See the OpenWrt guide to [expand the root filesystem](https://openwrt.org/docs/guide-user/advanced/expand_root). Install the Chinese language pack and SFTP server:

```sh
apk add luci-i18n-base-zh-cn
apk add openssh-sftp-server
```

Install [OpenClash](https://openclash.net/).
