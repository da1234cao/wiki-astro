---
title: "strongswan实验"
date: "2026-12-09 22:07"
description: "使用 strongSwan（swanctl/VICI）搭建 IKEv2 站点到站点 IPsec 隧道实验：证书签发、swanctl 配置、策略路由 220 表问题排查，以及 XFRM 策略与数据包流程解读"
tags:
  - network
---

## 前言

前置阅读：[strongSwan与IPsec概念解析](/computer/network/analysis-strongswan-and-ipsec-concepts/)

在了解了 "strongSwan介绍" 和 "IPsec 协议"后，简单的使用 strongSwan 还是挺容易的。

## 运行 strongSwan site-to-site IPsec 实验

### 安装

参考：https://docs.strongswan.org/docs/latest/install/install.html

> 当安装 strongswan 时，系统会同时安装传统的守护进程和配置后端。如果想改用 swanctl/VICI 架构，则应安装 charon-systemd 和 strongswan-swanctl 软件包，并卸载 strongswan-starter 和 strongswan-charon 这两个软件包。请确保系统中只安装 charon-systemd 或 strongswan-starter 其中一个软件包。或者，至少禁用它们所安装的两个 systemd 服务单元中的一个：charon-systemd 对应strongswan.service; strongswan-starter 对应：strongswan-starter.service

```shell
# 提供 swanctl 命令
apt install strongswan-swanctl

# 提供 systemd 管理的 IKE 守护进程
apt install charon-systemd

# 不要安装传统的 strongswan-starter, 这是 ipsec 命令的控制方式
apt purge -y \
    strongswan \
    strongswan-starter \
    strongswan-charon
```

### 拓扑

dummy 网口模拟各站的内网网段（网关本机持有内网地址，流量从网关发出直接匹配流量选择器）：

```
   vm1 (站点1网关)                              vm2 (站点2网关)
 ┌─────────────────────┐   实验链路    ┌─────────────────────┐
 │ dummy1 10.1.0.1/24  │               │ dummy1 10.2.0.1/24  │   ← 内网网段
 │ ens37   10.0.0.1/24 │ ══ IPsec ══  │ ens32   10.0.0.2/24 │   ← 公网链路
 └─────────────────────┘   隧道模式    └─────────────────────┘
   TS: 10.1.0.0/24                              TS: 10.2.0.0/24
```

### 隧道参数

| 项目 | 值 |
|---|---|
| 形态 | site-to-site，隧道模式 (mode = tunnel) |
| IKE | IKEv2，aes128-sha256-modp3072 |
| ESP | aes128-sha256 |
| 身份标识 | vm1: `C=CN, O=lab, CN=vm1`；vm2: `C=CN, O=lab, CN=vm2`，均由实验 CA（`CN=lab-ca`）签发 |
| TS | local 10.1.0.0/24 ↔ remote 10.2.0.0/24 |
| 触发方式 | `start_action = start`，daemon 启动的时候建立 |

### 网络配置

两端分别执行：

```bash
# vm1
ip addr add 10.0.0.1/24 dev ens37
ip link add dummy1 type dummy
ip addr add 10.1.0.1/24 dev dummy1
ip link set dummy1 up

# vm2
ip addr add 10.0.0.2/24 dev ens32
ip link add dummy1 type dummy
ip addr add 10.2.0.1/24 dev dummy1
ip link set dummy1 up
```

### 证书

在 vm1 上用 openssl 自建实验 CA 并签发两端证书（私钥留在签发处，各自只拿自己的）：

```bash
mkdir -p /root/ipsec-pki && cd /root/ipsec-pki
openssl req -x509 -newkey rsa:2048 -keyout ca-key.pem -out ca-cert.pem -days 3650 -nodes -subj "/C=CN/O=lab/CN=lab-ca"

# vm1
openssl req -newkey rsa:2048 -keyout vm1-key.pem -out vm1-req.pem -nodes -subj "/C=CN/O=lab/CN=vm1"
openssl x509 -req -in vm1-req.pem -CA ca-cert.pem -CAkey ca-key.pem -CAcreateserial -out vm1-cert.pem -days 1825

# vm2
openssl req -newkey rsa:2048 -keyout vm2-key.pem -out vm2-req.pem -nodes -subj "/C=CN/O=lab/CN=vm2"
openssl x509 -req -in vm2-req.pem -CA ca-cert.pem -CAkey ca-key.pem -CAcreateserial -out vm2-cert.pem -days 1825
```

放置到 swanctl 目录（两端各自执行，注意私钥 600）：

```bash
# vm1
install -m644 ca-cert.pem /etc/swanctl/x509ca/ca-cert.pem
install -m644 vm1-cert.pem /etc/swanctl/x509/vm1-cert.pem
install -m600 vm1-key.pem  /etc/swanctl/private/vm1-key.pem

# vm2
install -m644 ca-cert.pem /etc/swanctl/x509ca/ca-cert.pem
install -m644 vm2-cert.pem /etc/swanctl/x509/vm2-cert.pem
install -m600 vm2-key.pem  /etc/swanctl/private/vm2-key.pem
```

### swanctl 配置

`/etc/swanctl/swanctl.conf`，vm2 与 vm1 完全对称（local_addrs/remote_addrs、local_ts/remote_ts、证书与 id 互换）：

外层的 `vm1-vm2` 是 connection（IKE SA）名，内层 children 下的 `net-10-1-to-10-2` 是 CHILD SA 名。

```json
connections {
   vm1-vm2 {
      local_addrs  = 10.0.0.1
      remote_addrs = 10.0.0.2
      version = 2
      local {
         auth = pubkey
         certs = vm1-cert.pem
         id = "C=CN, O=lab, CN=vm1"
      }
      remote {
         auth = pubkey
         id = "C=CN, O=lab, CN=vm2"
      }
      children {
         net-10-1-to-10-2 {
            mode = tunnel
            local_ts  = 10.1.0.0/24
            remote_ts = 10.2.0.0/24
            start_action = start
         }
      }
   }
}
```

生效：

```bash
systemctl restart strongswan-swanctl.service
```

## 验证

### 解决路由问题

直接 ping 的话，ping 不通过。

```bash
root@ubuntu ~ [2]# ping 10.2.0.1
PING 10.2.0.1 (10.2.0.1) 56(84) bytes of data.
^C
--- 10.2.0.1 ping statistics ---
1 packets transmitted, 0 received, 100% packet loss, time 0ms
```

排查下。

```bash
# 路由走的不对
root@ubuntu ~ [1]# ip route get 10.2.0.1
10.2.0.1 via 192.168.80.2 dev ens33 src 192.168.80.128 uid 0
    cache

# 查看策略路由规则
root@ubuntu ~# ip rule show
0:      from all lookup local
220:    from all lookup 220
32766:  from all lookup main
32767:  from all lookup default

# 这是 strongSwan的配置说明：https://docs.strongswan.org/docs/latest/config/strongswanConf.html
# 220 这个策略路由是 strongSwan创建的
# 但是这个 table 不存在
root@ubuntu ~# ip route show table 220
Error: ipv4: FIB table does not exist.
Dump terminated

# 找AI查了下，CHILD SA 安装的那一刻，本端流量选择器 10.1.0.0/24 在本机上还没有任何地址（dummy1 还没起来），kernel-netlink没有可用的源地址，于是跳过了路由安装；之后 dummy1 上线触发的 roam 事件不会补装路由，220 表就一直空着
# 重建下 CHILD SA
systemctl restart strongswan.service

# 查看对应的日志
journalctl -u strongswan.service 
```

### 其他命令

```bash
swanctl --stats

# IKE SA + CHILD SA 
root@ubuntu ~# swanctl --list-sas
vm1-vm2: #3, ESTABLISHED, IKEv2, 45c63a1276d2bc74_i 21ade70a858bffd6_r*
  local  'C=CN, O=lab, CN=vm1' @ 10.0.0.1[4500]
  remote 'C=CN, O=lab, CN=vm2' @ 10.0.0.2[4500]
  AES_CBC-128/HMAC_SHA2_256_128/PRF_HMAC_SHA2_256/MODP_3072
  established 4196s ago, rekeying in 9513s
  net-10-1-to-10-2: #6, reqid 1, INSTALLED, TUNNEL, ESP:AES_CBC-128/HMAC_SHA2_256_128
    installed 786s ago, rekeying in 2528s, expires in 3174s
    in  c74331d1,      0 bytes,     0 packets
    out c50c19fc,      0 bytes,     0 packets
    local  10.1.0.0/24
    remote 10.2.0.0/24
```

## XFRM 查询

暂时不想再深入了解了，简单的了解下 XFRM。

因为即使不太了解 XFRM, 也可以简单的配置使用 strongSwan。

### XFRM 的策略查看

```bash
ip xfrm state             # ESP SA：SPI、算法、密钥、计数器
ip xfrm monitor           # 实时 XFRM 事件

# dir out/fwd/in 三条，TS 10.1.0.0/24 ↔ 10.2.0.0/24
root@ubuntu ~# ip xfrm policy
src 10.1.0.0/24 dst 10.2.0.0/24 
        dir out priority 375423 
        tmpl src 10.0.0.1 dst 10.0.0.2
                proto esp spi 0xc643cd7c reqid 1 mode tunnel
src 10.2.0.0/24 dst 10.1.0.0/24 
        dir fwd priority 375423 
        tmpl src 10.0.0.2 dst 10.0.0.1
                proto esp reqid 1 mode tunnel
src 10.2.0.0/24 dst 10.1.0.0/24 
        dir in priority 375423 
        tmpl src 10.0.0.2 dst 10.0.0.1
                proto esp reqid 1 mode tunnel
src 0.0.0.0/0 dst 0.0.0.0/0 
        socket in priority 0 
src 0.0.0.0/0 dst 0.0.0.0/0 
        socket out priority 0 
src 0.0.0.0/0 dst 0.0.0.0/0 
        socket in priority 0 
src 0.0.0.0/0 dst 0.0.0.0/0 
        socket out priority 0 
src ::/0 dst ::/0 
        socket in priority 0 
src ::/0 dst ::/0 
        socket out priority 0 
src ::/0 dst ::/0 
        socket in priority 0 
src ::/0 dst ::/0 
        socket out priority 0 
```

`ip xfrm policy` 的输出内容，还挺有意思，我和AI友善的沟通了沟通。

strongSwan 装的 3 条隧道策略。三个方向各一条：


| 方向 | 作用 |
| :--- | :--- |
| `dir out` | 本机发出（含转发）的明文匹配 TS → 查 SA 加密封装后发出 |
| `dir fwd` | 本机解封装后、要继续转发给内网其他主机的包（你这台是网关，fwd 允许它把 10.2→10.1 的包转进内网） |
| `dir in` | 解封装后目的为本机的包，匹配才放行到本机协议栈 |

charon 给自己 IKE 套接字装的 4 组 bypass 策略。IKE 协商流量绝不能被 IPsec 策略抓去加密，否则就会出现"用隧道保护建立隧道的流量"的死循环。套接字设置`IP_XFRM_POLICY`后，这个 socket 的流量不再受全局 XFRM 策略管辖。

### XFRM Packet Flows

这节挺重要。只有了解 XFRM 的数据包流程，才能在复杂的网络系统中添加 IPsec 功能。

比如，我们需要在家用路由器的WAN上，启用 IPsec 功能。此时，要分析完整的数据包流量，必须得了解数据包时route,nat,IPsec的执行顺序。有个前置阅读：[Linux 网络转发机制：从 Bridge 到 Routing，再到 NAT](/computer/network/linux-network-forwarding-bridge-routing-nat/)

下面图片来自:[XFRM Reference Guide](https://docs.cilium.io/en/stable/reference-guides/xfrm/index.html)。这个图片要和上一节，结合着一起看。

![XFRM Packet Flows](../../assets/2026-12-09-7.png)

1. XFRM decode：IPsec 入方向解密和解封装
    - 根据 SPI、目的地址、协议等查找 XFRM State。
    - 执行 ESP 解密。去掉 ESP 封装，恢复出原始内层 IP 报文，将处理后的报文重新交给 IP 协议栈。
2. XFRM IN policy：负责验证解封装后的流量是否符合安全策略。
    - 收到的报文, 解封装后，判断是否符合本机配置的 IPsec 入方向安全策略。
    - XFRM 策略不是接口防火墙，它管不着明文流量。dir in / dir fwd 策略的验收对象是带着 IPsec 解封装历史的包（内核在 skb 上记了 sec_path，即"这个包是从哪个 SA 解出来的"）。没有这段历史的明文包，入站路径上根本不做 XFRM 策略匹配，直接进协议栈，该收收。
3. XFRM FWD policy：专门用于处理经过本机转发的 IPsec 流量
    - 报文经过 XFRM decode，解密出内层 IP 包; 内层 IP 包的目的地址不是 Linux 本机，需要将报文转发出去；
    - 它主要检查：经过 IPsec 解封装后、准备转发的报文，是否符合转发方向的 IPsec 安全策略。
4. XFRM OUT policy：出方向安全策略查询
    - 根据源地址、目的地址、协议、端口等匹配 Policy。查找对应的 XFRM State。判断是否需要 IPsec 封装。
5. XFRM encode：IPsec 出方向加密和封装

上面有个有意思的地方，`XFRM FWD policy` 后面还跟着一个 `XFRM OUT policy` 。如果了解 netfilter 的话，会感觉 XFRM 这里有点奇怪。问问AI, 它还是有用途的，比如下面这两个场景：
- 只需要解密，不需要再次加密
- 解密之后，还需要通过另一个 IPsec 隧道加密

反正，大概就是这么回事吧。脑子有点累，下次遇到的时候再迭代了解。