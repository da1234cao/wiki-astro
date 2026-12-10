---
title: "Configuring a Static IP on Linux"
date: "2024-09-16 22:11:44"
tags:
  - linux
  - network
---

# Introduction

On a Linux desktop, a static address can usually be configured in the system settings. On a server, the older approach is to edit files such as `/etc/network/interfaces`; the exact files and formats vary across distributions and releases. This note records practical methods for Ubuntu and Rocky Linux.

## Ways to change software configuration

Software needs configuration because different users use the same program in different ways. Settings are commonly stored in files using formats such as INI, JSON, TOML, or XML, then loaded at startup, on a signal, or during a periodic reload. JSON supports nested structures and remains readable, while INI is generally limited to a simpler hierarchy.

Editing a configuration file directly offers fine-grained control, but upgrades can change the supported fields. A program's command-line tool can shield users from some of those details. A graphical interface is often the most approachable option, although it costs more to build. In general, configuration is easiest through a UI, then a CLI, then direct file editing. Network setup offers all three approaches too.

## Ubuntu networking components

The [Netplan tutorial](https://netplan.readthedocs.io/en/stable/netplan-tutorial/) and [static address examples](https://netplan.readthedocs.io/en/stable/examples/#how-to-configure-a-static-ip-address-on-an-interface) are useful references. Ubuntu installations may involve:

- **NetworkManager**, commonly used on desktops. `nmcli` and `nmtui` are its command-line interfaces.
- **systemd-networkd**, another network manager often used on servers.
- **Netplan**, a configuration renderer that can generate configuration for either NetworkManager or networkd.

These components explain why more than one tool may appear to configure the same interface. For background, see Ubuntu's [NetworkManager and Netplan overview](https://ubuntu.com/core/docs/networkmanager/networkmanager-and-netplan).

## Configure a static address with Netplan

Inspect the current interfaces with `ip` or `netplan status`. To add `10.0.3.15/24` to `ens21`, Netplan can create the YAML structure for you:

```sh
sudo netplan set --origin-hint ens21-interface 'ethernets.ens21.addresses=["10.0.3.15/24"]'
cat /etc/netplan/ens21-interface.yaml
```

The generated configuration is similar to:

```yaml
network:
  version: 2
  ethernets:
    ens21:
      addresses:
        - "10.0.3.15/24"
```

Review the complete merged configuration with `netplan get`. Disable DHCP and configure DNS when required:

```sh
sudo netplan set ethernets.ens21.dhcp4=false
sudo netplan set ethernets.ens21.dhcp6=false
sudo netplan set 'ethernets.ens21.nameservers.addresses=["114.114.114.114","8.8.8.8"]'
```

Use `sudo netplan try` to test a change with a rollback opportunity, then `sudo netplan apply` to apply it. Netplan provides a consistent interface, though it has to render settings for different network managers.

## Configure with nmcli or nmtui

`nmtui` provides a text-based menu, while `nmcli` exposes the same NetworkManager profiles as commands. Start by checking device state:

```sh
nmcli device status
```

Create an automatically activated Ethernet profile for `ens22`, then assign a static IPv4 address:

```sh
sudo nmcli connection add type ethernet con-name ens22 ifname ens22 autoconnect yes
sudo nmcli connection modify ens22 ipv4.method manual
sudo nmcli connection modify ens22 ipv4.addresses "10.0.4.15/24"
```

The profile can then be edited in `nmtui` or with more `nmcli connection modify` commands. Depending on the Ubuntu release, NetworkManager may reload the changes automatically; `nmcli connection reload` is available when needed.

Other Linux distributions may not use Netplan. On many of them, NetworkManager's `nmcli` or `nmtui` is the usual way to configure a static address.
