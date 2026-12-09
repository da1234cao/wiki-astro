---
title: "strongSwan与IPsec概念解析"
date: "2026-12-09 15:20:00"
description: "介绍 strongSwan 的核心概念（IKE、SA、CHILD_SA、配置体系、路由）和 IPsec 协议（ESP 传输/隧道模式、IKEv2 协商流程）"
tags:
  - network
---

## 摘要

VPN 本身有两个需求：
- 让网络或主机能够跨越公网通信；
- 确保通信过程安全；

IPsec（Internet Protocol Security）是一套工作在 IP 层的安全协议集合，用于在公网或不安全网络中为 IP 数据包提供加密和认证，常用来搭建 VPN。

IPsec 协议主要由两部分组成：
-  ESP (Encapsulating Security Payload, 封装安全有效载荷) 协议用于保护两个 IPsec 终端之间传输的 IP 数据包。
-  IKEv2(Internet Key Exchange Version 2, 互联网密钥交换) 是 IPsec 的控制平面协议，负责双方身份认证、密钥协商。它决定 ESP 使用什么加密算法、密钥和流量保护规则。

Linux 内核的 XFRM，负责执行 ESP 数据包的实际处理。

strongSwan 实现了 IKEv2 控制平面，负责协商和管理 IPsec SA(Security Association)，并通过 Linux 内核 XFRM 接口配置 ESP 数据平面；ESP 数据包的实际加解密通常由 Linux 内核完成。

本文介绍两个内容：strongSwan 和 IPsec 协议。

本文不包含实验部分，实验部分，我会单开一篇文档。

## strongSwan 介绍

普通的软件，用户可以直接上手操作。

专业的软件，需要了解其中的一些概念，或者名词解释，才能理解它的相关操作。

这方面，最好的文档，大概率是官方文档，详见: [Introduction to strongSwan](https://docs.strongswan.org/docs/latest/howtos/introduction.html#_host_to_host_configurations)

strongSwan 是一个开源的 IPsec VPN 软件实现。它主要用于在两台计算机、两个网络或者远程客户端之间建立安全的通信连接。

### Site-to-Site 网络结构

本文只考虑, Site-to-Site, 即两个网络之间的连接。这种情况, strongSwan 一般部署在网关上, 普通用户无感。(Remote Access 那种, 感觉还挺麻烦的, 需要考虑IP分配, 考虑nat)

![topology](../../assets/2026-12-09-1.png)

参考上图，位于 moon gateway 后面的 10.1.0.0/16 网段, 和 Sun gateway 后面的 10.2.0.0/16 网段可以互联。例如，主机 Alice 和 Bob 可以安全地彼此通信。**这里面有个注意点，即两个地点，必须使用不同网段**，这样流量才能走到网关。如果使用相同网段, 主机直接发送 arp, 而不是走路由了。 

### 名词解释

1. IKE(Internet Key Exchange, 互联网密钥交换协议)
    - IKE有两个版本。 strongSwan 同时支持 IKEv1 和 IKEv2。IKEv1 已经被正式弃用。如果一个新产品, 还在使用 IKEv1, 那这个选择挺糟糕的。
    - 负责身份认证、密钥协商、建立和维护安全关联。
2. SA(Security Association)
    - 双方约定好的一套安全通信参数和状态, 比如加密算法, 加密密钥, SPI（安全参数索引）等
3. IKE_SA
    - IKE 协议自身建立的SA, 主要用于保护两个节点之间的 IKE 控制消息。用于保护后续的密钥协商，以及创建、删除 CHILD_SA
4. CHILD_SA
    - 用于 IPsec 数据保护的SA, 定义如何加密和认证这些数据。
5. SP(Security Policy, 安全策略)
    - Security Policy 用来规定哪些网络流量需要进行 IPsec 保护，以及应该如何处理。
    - SA 和 SP 的区别：SA 保存安全通信参数, 定义如何加密。SP 定义安全流量匹配规则, 确定哪些数据需要加密
6. SPI(Security Parameters Index, 安全参数索引)
    - 它是一个用于标识 SA 的 32 位数值。当 Linux 收到一个 ESP 数据包时，可以通过 ESP 头部中的 SPI，找到对应的 SA，从而知道应该使用什么密钥和算法处理数据。
    - 可以先把 SPI 理解成，SA 的一个识别编号

### 认证方式

strongSwan 支持多种认证方式

| 认证方式 | 英文名称 | 主要用途 |
| :--- | :---: | :--- |
| 公钥认证 | Public Key Authentication | 使用证书验证身份 |
| 预共享密钥 | PSK Authentication | 使用双方预先共享的密钥 |
| EAP | Extensible Authentication Protocol | 支持多种用户认证方式(包含用户名和密码认证) |
| XAuth | Extended Authentication | IKEv1 中常见的用户名密码认证 |

我之前看过 《图解密码技术》, 虽然有些东西忘了，但是证书相关的认证逻辑还记得，所以这里不补充证书的内容：[密码学简述](https://da1234cao.blog.csdn.net/article/details/124182382)

strongSwan 中, 我还是比较喜欢账号和密码这套。因为一个员工离职的时候，吊销账户的时候，比较容易。虽然，选择证书验证方式的时候，也能吊销证书就是了。

### strongSwan 的配置体系

strongSwan 有并存的两套配置体系。两套体系共用同一个 charon 核心进程，最终由 Linux 内核的 XFRM 负责 IPsec 数据包的加密、解密和策略匹配。一般，用新的 swanctl 就行。

- charon：真正负责 IKE 协商、认证和管理 IPsec 连接的守护进程。
- swanctl：管理员用来向 charon 下发配置、发起连接和查看状态的命令行工具。

![swanctl-vs-ipsec](../../assets/2026-12-09-2.png)

### 路由

strongSwan 保护的子网是不同网段的。如果 IPsec 在路由的默认网关上生效, 那直接使用没有什么问题。如果一个服务器，有多个接口, IPSec 又在非默认网关上生效。这时候，就得考虑路由问题了。

strongSwan 对应的 CHILD_SA 成功建立后，默认根据相关配置，安装路由。它根据配置文件中的保护网段，将去往这些网段的路由安装到 Linux 的路由表 220，而不是主路由表（main，通常是表 254）。

strongSwan 提供了几个配置项，可以在 strongswan.conf 中配置。这些配置是默认开启的，如果感觉路由不正常，可以排查排查。

```shell
charon {
    install_routes = yes
    routing_table = 220
    routing_table_prio = 220
}
```

## IPsec 协议介绍

官方文档见： [Introduction to the IPsec Protocol](https://docs.strongswan.org/docs/latest/howtos/ipsecProtocol.html)

IPsec(IP Security) 和 IKE(Internet Key Exchange) 有相关的 RFC, 但是我没去读过: [RFC 6071: IP Security (IPsec) and Internet Key Exchange (IKE) Document Roadmap | RFC Editor](https://www.rfc-editor.org/info/rfc6071/)

IPsec 的两个核心组成部分：
- IKEv2 — 控制平面，负责身份认证、密钥协商、建立和维护安全关联。
- ESP — 数据平面，负责真正保护 IP 数据包，提供加密、完整性校验等能力。

### ESP（Encapsulating Security Payload）

ESP 协议负责保护两个 IPsec 通信端点之间传输的 IP 数据包。它的 IP Protocol Number 是 50。**它直接承载在 IP 层上，没有 TCP/UDP 端口号**。

ESP 有两种工作模式：Transport Mode（传输模式），Tunnel Mode（隧道模式）。

这两个模式的区别，主要在于，ESP 到底保护原始 IP 包的哪一部分，以及是否重新增加一个 IP 头部。

传输模式：在IPsec传输模式下，原始IP报头被保留，仅对IP数据包承载的第4层有效载荷进行加密。ESP报头被插入到原始IP报头和加密的有效载荷之间。

![espTransportModePacket](../../assets/2026-12-09-3.png)

隧道模式：在IPsec隧道模式下，整个IP数据包被ESP封装，并添加一个外部IP报头：

![espTunnelModePacket](../../assets/2026-12-09-4.png)

Linux 内核中的 XFRM 就负责实现这类 IPsec 数据包处理，包括根据安全策略选择 SA、执行 ESP 封装和解封装等。

### IKEv2(Internet Key Exchange Version 2)

IKE 的作用是让两个 IPsec 通信端点完成：协商安全参数，身份认证，密钥交换，创建 IPsec Security Association（SA），定期更新密钥和 SA。

IKEv2 建立连接的完整过程：(我不太了解，看个大概)
- IKE_SA_INIT：双方得到共享密钥材料，后续 IKE 消息可以加密保护
- IKE_AUTH：双方身份认证，双方通常会协商并建立第一个 CHILD_SA。
- CREATE_CHILD_SA：建立额外的 CHILD_SA，或者对已有 SA 进行 Rekey(定期更新密钥)。

### NAT Traversal(NAT-T)

ESP 使用 IP 协议号 50，它没有 TCP/UDP 那样的端口号。

普通 NAT（更准确地说，PAT，即端口地址转换）通常根据协议、源 IP、源端口、目的 IP、目的端口等信息建立映射。

所以，ESP 天生不适合穿越 NAT。

NAT-T 的解决办法：把 ESP 放进 UDP。这样 NAT 看到的就不再是一个没有端口的 ESP 包，而是一个 UDP 数据包。

![NAT-T](../../assets/2026-12-09-5.jpg)

IKEv2 最初使用 UDP 500 端口进行协商。

当两端检测到 NAT 存在时，就会使用 UDP 4500 进行 NAT-T 通信。

这里有两种不同的数据：
- IKE 管理报文：仍然是 IKEv2，只是通过 UDP 4500 传输。
- ESP 业务报文：ESP 外面增加 UDP 4500 封装。

客户端在 NAT 后面，IPsec 隧道已经建立，但是几分钟没有业务流量。NAT 路由器可能认为这个 UDP 映射已经不再使用，于是删除映射表项。之后 VPN 网关发来的 UDP 4500 报文就可能无法到达客户端。strongSwan 的解决办法是定期发送 NAT-T Keepalive, 用来刷新 NAT 设备中的映射记录。

strongSwan 通常会自动检测 NAT：
- 如果检测到 NAT，就使用 NAT-T。
- 如果没有检测到 NAT，通常直接使用 ESP。

IKEv2 是通过 NAT Detection（NAT 检测）机制判断通信路径中是否存在 NAT 的。一方，将自己的源地址和端口计算哈希值，并将其放在 IKE 报文中。另一方，收到报文后，从实际收到的 IP 包中读取源 IP 和 UDP 源端口，再计算一次。如果两次计算结果一致，说明源地址和端口没有被中途修改。

## strongSwan 和 XFRM 之间的关系

IPsec 协议的核心组成部分是 IKE 和 ESP。

strongSwan 实现了 IKEv2 控制平面，负责协商和管理 IPsec 安全关联（SA），并通过 Linux 内核 XFRM 接口配置 ESP 数据平面；ESP 数据包的实际加解密通常由 Linux 内核完成。

![strongSwan-and-XFRM](../../assets/2026-12-09-6.png)

## 附录

### 我为什么会去了解strongSwan

上个月，有个项目使用了 strongswan。但是，不知道为什么，它不稳定，总是周期性的断开。之前负责这块开发的人员，已经离职了。然后，我被派出去，解决这个问题。

出差的时候，我对 strongswan 的了解，可谓是小葱拌豆腐，一清二白。经过几天的排查，抓包看到了问题。IKE SA 采用了证书的方式认证，协议报文通过UDP发送，发送方的MTU 比较大，大于 1500 了，导致包含证书的数据包(比较大)，被中间的路由器分片了，且其中一个路由器的分片功能有问题，分片后的包，校验和是错的。这导致了，上层的 strongswan 应用没有收到正确的报文，提示证书认证有问题。

当时解决问题，属于是赶鸭子上架。得补课，了解了解这个 strongswan 的使用，避免下次出问题的时候，抓瞎。

### 不同 VPN 之间的差异

常见的 vpn 有 OpenVPN, WireGuard, strongSwan。这三种 VPN 的差别还挺大。

**我实际并不了解这三种 vpn，因为不做vpn相关开发，没有在它们上面消耗足够的时间**。

我以前使用 TUN/TAP 接口的时候，简单了解过 [vpn的基本原理](/computer/network/vpn-basics/) 。OpenVPN 的数据路径和这个过程类似：通过路由表将数据包导入 TUN/TAP 虚拟网卡，再由用户态 OpenVPN 进程读取数据包，完成加密和封装，最后通过物理网卡以 UDP 或 TCP 发送出去。

三年前，我尝试部署过 wireguard , 但是当时好像偷懒了，工作文件夹创建了，但是内容没写 [demo-2/18-WireGuard-introduce](https://github.com/da1234cao/demo-2/blob/laboratory/18-WireGuard-introduce/README.md)。但是，我现在还记得当时的结论。vpn 可以如此容易的部署，所有安全厂商的 vpn 应该都死掉才是。但是，现在，感觉每个安全厂商都有自己的vpn，然后卖给国企。扯远了。WireGuard 通过路由表将数据包导入 wg0 虚拟网卡，由 Linux 内核中的 WireGuard 模块根据目标 Peer 加密并封装成 UDP 数据包，最后通过物理网卡发送出去。

最近，接触了 strongSwan 。strongSwan 通过 Linux XFRM 根据 IPsec 策略（SPD）匹配数据包，使用对应的安全关联（CHILD_SA/SAD）进行 ESP 加密封装，最后通过物理网卡发送出去；其中 charon 负责协商和管理 SA，实际数据加解密主要由 Linux 内核完成。

上面介绍了三种vpn，但是按照流量路径来分类的话，可以分为两类：
- Policy-based VPN：通过 Policy 判断哪些流量需要加密
- Route-based VPN：通过路由将流量导入一个专门的虚拟接口，再处理

其实，strongSwan 应该也是支持 Route-based 方式的，只是我暂时还未了解到。

如果让我选择 vpn , 我大概率会选择 wireguard，相信 AI 的评价：

> WireGuard 出现得最晚，但它的设计理念反而最简洁。 它吸收了传统 VPN 多年来的经验，试图用更小的代码量和更少的配置实现安全的 VPN。

### 现在，阅读文档手册，真的比以前容易很多

直接把官方文档丢给AI, 让AI 带着学习。看不懂的地方，随时提问。

AI 还会自动提问问题，判断用户是否真的理解文档内容。

家长有时候会操心的娃娃的作业辅导。但是，感觉没啥必要。给娃娃一台电脑, 一个AI, 让娃娃自己学就行了。看不懂的就直接问。大问题看不懂，就拆分成小问题。请家教，效果可能不如充值AI。关键是，AI 还便宜。 