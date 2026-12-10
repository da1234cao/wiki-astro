---
title: "Changing the Default DNS Server"
date: "2025-06-07 10:49:14"
tags:
  - network
---
# The problem

I tried to clone a repository from GitHub one morning and was unexpectedly asked for a password. After a few attempts I noticed that the domain name had resolved incorrectly.

![](../../../assets/2025-06-07.png)

# Troubleshooting

The strongest fix would be to proxy DNS resolution. I suspected that changing the DNS server would be enough, though. I was using Ubuntu 24, so I flushed the DNS cache and tried another server:

```sh
resolvectl --help
resolvectl status
resolvectl statistics
resolvectl flush-caches

# The result is still wrong, so change the DNS server.
root@ubuntu24-1 ~/w/self# resolvectl query -4 github.com
github.com: 127.0.0.1                          -- link: ens33
-- Information acquired via protocol DNS in 14.1ms.
-- Data is authenticated: no; Data was acquired via local or encrypted transport: no
-- Data from: network

# This change is temporary.
resolvectl dns ens33 8.8.8.8
root@ubuntu24-1 ~/w/self# resolvectl query -4 github.com
github.com: 20.205.243.166                     -- link: ens33
-- Information acquired via protocol DNS in 47.0ms.
-- Data is authenticated: no; Data was acquired via local or encrypted transport: no
-- Data from: network

# Make it persistent.
netplan set ethernets.ens33.nameservers.addresses=["114.114.114.114","8.8.8.8"]
netplan apply
```

The DNS issue was fixed, but by then I no longer felt like writing code.

# Reference

- [Configuring a static IP on Linux](/en/computer/software/configuring-a-static-ip-on-linux/)
