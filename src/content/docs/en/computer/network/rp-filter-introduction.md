---
title: "Introduction to rp_filter"
date: "2025-08-07 20:58:08"
tags:
  - linux
  - network
---
# How it works

References: [Red Hat's reverse-path forwarding guide](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/6/html/security_guide/sect-security_guide-server_security-reverse_path_forwarding), [RFC 3704](https://datatracker.ietf.org/doc/html/rfc3704), and [an overview of the Linux `rp_filter` parameter](https://zhuanlan.zhihu.com/p/414499521).

`rp_filter` (reverse-path filtering) is a Linux kernel setting that can improve network security. Inspect it with `sysctl`:

```
root@localhost ~# sysctl -a | grep rp_filter
net.ipv4.conf.all.arp_filter = 0
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.arp_filter = 0
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.ens160.arp_filter = 0
net.ipv4.conf.ens160.rp_filter = 1
net.ipv4.conf.ens161.arp_filter = 0
net.ipv4.conf.ens161.rp_filter = 1
net.ipv4.conf.ens224.arp_filter = 0
net.ipv4.conf.ens224.rp_filter = 1
net.ipv4.conf.ens256.arp_filter = 0
net.ipv4.conf.ens256.rp_filter = 1
net.ipv4.conf.lo.arp_filter = 0
net.ipv4.conf.lo.rp_filter = 1
```

The kernel checks the packet's source address against the routing table to see whether the return path uses the expected interface. This helps prevent IP spoofing and can expose routing problems. In effect, it can prevent a packet received on one interface from leaving through another. This rejects asymmetric routing, where inbound and outbound routes differ. Routers often need asymmetric routing; most hosts do not, and usually send a packet back through the interface on which it arrived.

Change the value with `sysctl`. To preserve it across reboots, configure a file under `/etc/sysctl.d/`; see the [Arch Linux sysctl guide](https://wiki.archlinuxcn.org/wiki/Sysctl).

```
sysctl -w net.ipv4.conf.ens161.rp_filter=0
sysctl -w net.ipv4.conf.ens161.rp_filter=1
sysctl -w net.ipv4.conf.ens161.rp_filter=2
```

- `0`: Disable reverse-path checks.
- `1`: Strict mode. Look up the source address and require the return route to use the interface on which the packet arrived.
- `2`: Loose mode. Accept the packet if the source is reachable through any interface, even if the return route differs from the incoming interface.

# Experiment

The reflect server listens on `10.10.1.2:10000` and reflects each UDP packet it receives. The bystander echo server listens on `10.10.2.2:20000` and prints packets. An attacker crafts packets and sends them to the reflect server, which then sends them to the bystander. This resembles a DDoS amplification path: an attacker spoofs source addresses and a server spreads the traffic. `rp_filter` can suppress that forwarding.

![](../../../assets/2025-08-07-1.png)

Configure the network:

```
ip addr add 10.10.1.2/24 dev ens256
ip addr add 10.10.2.2/24 dev ens161

default via 192.168.38.1 dev ens160 proto dhcp src 192.168.38.248 metric 100
10.10.1.0/24 dev ens256 proto kernel scope link src 10.10.1.2
10.10.2.0/24 dev ens161 proto kernel scope link src 10.10.2.2
192.168.38.0/23 dev ens160 proto kernel scope link src 192.168.38.248 metric 100
```

Disable `rp_filter` for the experiment:

```
sysctl -w net.ipv4.conf.all.rp_filter=0
sysctl -w net.ipv4.conf.ens161.rp_filter=0
sysctl -w net.ipv4.conf.ens256.rp_filter=0
```

Reflect server on `10.10.1.2:10000`:

```python
import socket

def udp_echo_server(bind_ip, port):
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

    try:
        server_socket.bind((bind_ip, port))
        print(f"UDP reflect server {bind_ip}:{port} ...")

        while True:
            data, client_address = server_socket.recvfrom(1024)
            print(f"recv {client_address} data: {data.decode('utf-8', errors='replace')}")
            server_socket.sendto(data, client_address)
    except Exception as e:
        print(f"err: {e}")
    finally:
        server_socket.close()

if __name__ == "__main__":
    udp_echo_server("10.10.1.2", 10000)
```

Bystander echo server on `10.10.2.2:20000`:

```python
import socket

def udp_echo_server(bind_ip, port):
    server_socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)

    try:
        server_socket.bind((bind_ip, port))
        print(f"UDP echo server {bind_ip}:{port} ...")

        while True:
            data, client_address = server_socket.recvfrom(1024)
            print(f"recv {client_address} data: {data.decode('utf-8', errors='replace')}")
    except Exception as e:
        print(f"err: {e}")
    finally:
        server_socket.close()

if __name__ == "__main__":
    udp_echo_server("10.10.2.2", 20000)
```

The attacker crafts and sends packets to the reflect server:

```python
from scapy.all import Ether, IP, UDP, Raw, sendp, RandShort
import time

def send_udp_packets(iface, dst_ip, dst_port, num_packets=10):
    for i in range(num_packets):
        eth_layer = Ether(src="00:0c:29:78:ea:9e", dst="00:0c:29:78:ea:94")

        ip_layer = IP(src="10.10.2.2", dst=dst_ip)

        udp_layer = UDP(sport=20000, dport=10000)

        payload = Raw(load=f"hello world {i+1}")

        packet = eth_layer / ip_layer / udp_layer / payload

        sendp(packet, iface=iface, verbose=False)

        print(f"Sent packet {i+1}: {packet.summary()}")
        time.sleep(0.1)

if __name__ == "__main__":
    interface = "ens256"

    send_udp_packets(interface, "10.10.1.2", 8080, 10)
```

The malicious traffic now spreads from the reflect server to the bystander:

![](../../../assets/2025-08-07-2.png)

Enable `net.ipv4.conf.all.rp_filter` to suppress the forwarding. In this experiment, `all.rp_filter` and `ens256.rp_filter` both had to be set to `0` to disable filtering on `ens256`. Setting `all.rp_filter=1` and `ens256.rp_filter=0` did not disable it. The effective value may be combined using a logical OR, so both values must be zero.

# System counters

If you do not know about `rp_filter`, a dropped packet can be confusing. Network counters can help. `netstat -s` reads statistics from `/proc/net/netstat`; check the reverse-path filter counter like this:

```
root@localhost ~# netstat -s | grep -i filter
    IPReversePathFilter: 161
root@localhost ~# sysctl -w net.ipv4.conf.all.rp_filter=1
net.ipv4.conf.all.rp_filter = 1
root@localhost ~# netstat -s | grep -i filter
    IPReversePathFilter: 171
```
