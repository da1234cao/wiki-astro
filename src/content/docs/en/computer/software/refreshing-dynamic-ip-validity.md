---
title: "Refreshing a DHCP Lease Before It Expires"
date: "2025-04-16 22:22:12"
tags:
  - network
---
# Introduction

There is a Debian mini PC on my desk that I access over the network. For a week, my laptop could not connect to it each morning. Restarting the mini PC restored its network connection. After spending ten minutes restarting it every morning for several days, I decided to investigate.

# Finding the cause

The mini PC was unreachable each morning but worked again after a reboot. I could not log in to the company router, so I had to inspect the host itself. The clue was in the address output:

```text
4: wlp3s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP group default qlen 1000
    link/ether 04:f4:d8:17:fa:03 brd ff:ff:ff:ff:ff:ff
    inet 192.168.39.92/23 brd 192.168.39.255 scope global dynamic noprefixroute wlp3s0
       valid_lft 85296sec preferred_lft 85296sec
```

The router's DHCP lease lasted 85,296 seconds, or about 23.69 hours. I usually arrived at work at 9:30. One morning I had restarted the PC at 9:30; after 23.69 hours, while the PC had no network traffic overnight, its address expired just before 9:30. Rebooting caused DHCP to assign the same address again, restoring connectivity.

# Solutions

Since the problem was an expired dynamic address, I needed to keep the address valid. I could not change the router because I did not have access to its administration page.

## Option 1: Extend the lifetime

I could change the local address lifetime, but I was unsure whether this would affect the router's DHCP server. If the change is only local, the router may still reassign the address after its own lease expires, so this may not help:

```sh
ip address change 192.168.39.92/23 dev wlp3s0 valid_lft forever preferred_lft forever

ip addr show dev wlp3s0
4: wlp3s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP group default qlen 1000
    link/ether 04:f4:d8:17:fa:03 brd ff:ff:ff:ff:ff:ff
    inet 192.168.39.92/23 brd 192.168.39.255 scope global noprefixroute wlp3s0
       valid_lft forever preferred_lft forever
```

## Option 2: Renew the lease periodically

Create a script that renews the DHCP lease every six hours. It may not change the lease before expiration, but renewing should help if the old lease is close to expiring.

```sh
nano /usr/local/bin/refresh_dhcp_lease.sh
chmod +x /usr/local/bin/refresh_dhcp_lease.sh

# Script contents:

#!/bin/bash

INTERFACE="wlp3s0"

echo "Refreshing DHCP lease for $INTERFACE..."
sudo dhclient -v $INTERFACE
```

Schedule it with cron:

```cron
# Edit the current user's cron table.
crontab -e

# Run every six hours.
0 */6 * * * /usr/local/bin/refresh_dhcp_lease.sh >> /var/log/dhcp_refresh.log 2>&1

# Check the service and scheduled jobs.
sudo systemctl status cron
crontab -l
```

## Option 3: Use a static IP

A static address does not expire. See [Configuring a static IP on Linux](/en/computer/software/configuring-a-static-ip-on-linux/).
