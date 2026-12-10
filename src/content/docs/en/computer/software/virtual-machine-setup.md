---
title: "Setting Up Virtual Machines"
date: "2024-10-16 16:40:00"
tags:
  - software
---
# Introduction

I needed several virtual machines for network experiments. I tried installing PVE using the [Proxmox guide for Debian 12](https://pve.proxmox.com/wiki/Install_Proxmox_VE_on_Debian_12_Bookworm) and [this Debian guide](https://blog.csdn.net/qq_46821036/article/details/138504017).

My GMK mini PC could not get network access when the company Ethernet cable was plugged in. I could not tell whether the issue was the port hardware or the network. PVE requires Ethernet, so I had to abandon that approach for now. If PVE ever supports bridging a wireless NIC, I may try again. With only Wi-Fi, I could not find a better VM manager.

I went back to VirtualBox. The trade-off is that I cannot manage VMs in a web UI; I have to log in to the desktop session.

# VirtualBox

## Install VirtualBox on Debian

References: [installing VirtualBox on Debian 12](https://www.linuxtechi.com/how-to-install-virtualbox-on-debian/), [VirtualBox Linux downloads](https://www.virtualbox.org/wiki/Linux_Downloads), and [installing VirtualBox 7.1 on Ubuntu 24.04](https://linuxiac.com/how-to-install-virtualbox-on-ubuntu-24-04-lts/).

```sh
sudo apt install curl wget gnupg2 lsb-release -y
curl -fsSL https://www.virtualbox.org/download/oracle_vbox_2016.asc|sudo gpg --dearmor -o /etc/apt/trusted.gpg.d/vbox.gpg
curl -fsSL https://www.virtualbox.org/download/oracle_vbox.asc|sudo gpg --dearmor -o /etc/apt/trusted.gpg.d/oracle_vbox.gpg

echo "deb [arch=amd64] http://download.virtualbox.org/virtualbox/debian $(lsb_release -cs) contrib" | sudo tee /etc/apt/sources.list.d/virtualbox.list

sudo apt update
# sudo apt install linux-headers-$(uname -r) dkms -y
sudo apt install virtualbox-7.0 -y

sudo usermod -aG vboxusers $USER
reboot
```

## Install or remove Guest Additions without a guest UI

```sh
# The device appears after mounting Guest Additions.
ls -alh /dev/cdrom
mount /dev/cdrom /mnt/Additions/

# Install Guest Additions.
./VBoxLinuxAdditions.run

# Remove Guest Additions.
./VBoxLinuxAdditions.run uninstall
```

# Manage Ubuntu 24 VMs

## Increase swap space

When memory is low, add swap. Check for OOM events and current swap use, then recreate the swap file:

```sh
dmesg | grep -i oom
swapon --show
NAME      TYPE SIZE   USED PRIO
/swap.img file   2G 271.4M   -2

sudo swapoff /swap.img
dd if=/dev/zero of=/swap.img bs=1G count=10
mkswap /swap.img
swapon /swap.img
swapon --show
```

## Disable password-based SSH login

See [this Super User discussion](https://superuser.com/questions/1022637/ssh-passwordauthentication-no-has-no-effect):

```sh
sshd -T | grep passwordauthentication

# Disable password login; restart sshd and check again.
rm /etc/ssh/sshd_config.d/*
```

# Manage Debian 12 VMs

## Move the dock

The dock is at the bottom by default. To move it to the left, see [this Debian forum thread](https://forums.debian.net/viewtopic.php?t=155401):

```sh
sudo apt install gnome-shell-extension-dashtodock
gnome-extensions list

# Restart GNOME to make Dash to Dock appear in Extensions, then configure it there.
```
