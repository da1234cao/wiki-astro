---
title: "Linux 网络转发机制：从 Bridge 到 Routing，再到 NAT"
description: "当一个系统的 bridge、route、nat 同时开启，数据包进入系统后会经过哪些流程？本文从 netfilter 的 hook 点出发，梳理 Linux 从二层桥接到三层路由再到 NAT 的完整转发路径。"
date: "2026-12-07 16:39:00"
tags:
  - network
---

## 前言

二层的交换机, 三层的路由和nat, 每个单独来看的话，我们似乎都能明白它的大致原理。我之前整理过一篇 [交换机简介](/computer/network/switch-introduction/), 也 [vibe coding 过一个 demo switch](https://github.com/da1234cao/vibe-switch/blob/main/README_zh.md)。

但是，当一个系统中，这些功能全部开启的时候，这其中的网络转发过程，就值得考虑考虑了。

最常见的场景，就是一个普通的路由器: 它有多个LAN口，这些LAN口在一个bridge中; 它有br-lan, 这就涉及到一个二层口的进入的数据包，如何进入三层; 它可以将LAN口从 bridge 中移除，作为普通的三层口，这可能就涉及到路由; br-lan 上收到的流量，从 WAN 口出去，这可能就涉及到 nat。如果此时还需要配置 VXLAN / ipsec 等功能，不了解其中的转发机制，是配置不好的。

还有一些小众场景，就是在用户态，实现 Linux 内核态的这些功能。一个数据包，是一块内存，它会穿越众多模块。如果没有全局视角，很容易把内存字段给破坏掉，或者做出一些奇怪的设计。不管在哪里实现网络转发机制，都应该参考内核的转发流程，避免盲目决策。

这些场景，都要求我们对 Linux 转发机制，有个全局视角。

本文，只分析一个问题：如果一个系统的bridge, route, nat 同时开启，当数据包进入系统的时候，它会经过哪些流程。

## 一般认识

![Linux路由器局域网拓扑图](../../assets/2026-12-07-1.png)

这是一张家用路由器，常见的网络结构。下面是一些结论: 

1. 二层的LAN口收到包, 这个包的 dst mac 对应的接口, 必然直连 bridge。
    - dst mac 对应的接口，可能是 br-lan, 也可能是下挂的PC设备。
    - bridge 的转发表，决定这个包, 从那个口发出。
2. 如果包的 dst ip 是 br-lan 地址，则 dst mac 必然 br-lan 的 mac
    - 这种情况，比较常见的场景，是 br-lan 上监听了路由器的管理地址, 监听了dhcp server
3. 如果包的 dst ip 和 br-lan 在不同网段，dst mac 也是 br-lan 的 mac
    - 因为此时，这个包走的是PC的默认网关，dst mac 是默认网关 br-lan 的mac
    - 数据包, 从二层进入三层, 然后执行 snat 后，从WAN 口出去

## 再深入一些

上面只是一些结论，如果想要了解的更深入一些，则需要从 nftables/netfilter 的层次去了解。

我曾经梳理过，当时也没梳理明白: [iptables的基本使用](/computer/network/basic-use-of-iptables/) , [nftables的基本使用](/computer/network/basic-use-of-nftables/)

现在理解的稍微好点, 但也没好多少。

![nf-hook](../../assets/2026-12-07-2.png)

接口收到包后，先看接口类型，看接口是否在 bridge 中。如果是二层接口, 则进入 bridge 的处理流程。如果不是二层口, 则根据ether type 来决定处理流程。

先看 bridge layer:

1. `prerouting bridge` 是 Linux Bridge 的 NF_BR_PRE_ROUTING Hook, 在数据包进入 Linux Bridge 的转发决策之前。
2. `Input Bridge` 是 Linux Bridge 的 NF_BR_LOCAL_IN Hook 点。它的作用是处理那些经过 Bridge 转发决策后，被判定为发往 Linux 本机的数据包。
    - 比如, 发往 br-lan 的数据包。这些数据包, 会脱去二层头, 进入三层。
3. `Forward Bridge`是 Linux Bridge 的 NF_BR_FORWARD Hook 点。它的作用是处理那些经过 Bridge 转发决策后，需要从一个 Bridge 端口转发到另一个 Bridge 端口的数据帧。
    - 比如，挂在相同 br-lan 下的, 两个PC之间的通信。
4. `Postrouting Bridge` 是 Linux Bridge 的 NF_BR_POST_ROUTING Hook 点，它的作用是在数据帧离开 Bridge、从网卡发出之前，对数据帧进行最后一次处理。
5. `Output Bridge`是 Linux Bridge 的 NF_BR_LOCAL_OUT Hook 点，它的作用是处理由 Linux 本机产生、准备通过 Bridge 发送出去的数据帧。
    - 比如 br-lan output 方向的流量

如果不是二层口, 则根据ether type 来决定处理流程。如果是 arp 报文，也有对应的两个 hook 点。

如果是 ip 报文，则进入IP layer:

1. `Prerouting Hook`（NF_INET_PRE_ROUTING）是 Linux Netfilter 在 IP 层定义的一个 Hook 点，它的作用是处理刚刚进入 IP 协议栈、但尚未进行路由决策的 IP 数据包。
    - 比如, 不太常见的 DNAT, 就是在这个hook点做的。
2. `Routing Decision`（路由决策）是 Linux IP 协议栈中的一个关键处理步骤，它的作用是根据数据包的目标 IP 地址，查询路由表，决定数据包应该如何处理、从哪里发出。
3. `Input Hook`（NF_INET_LOCAL_IN）是 Linux Netfilter 在 IP 层定义的一个 Hook 点，它的作用是处理经过路由决策后，确定发往 Linux 本机的 IP 数据包。
4. `Forward Hook`（NF_INET_FORWARD）是 Linux Netfilter 在 IP 层定义的一个 Hook 点，它的作用是处理经过路由决策后，需要由 Linux 转发到其他网络的数据包。
5. `Postrouting Hook`（NF_INET_POST_ROUTING）是 Linux Netfilter 在 IP 层定义的一个 Hook 点，它的作用是在 IP 数据包即将从网络接口发出之前，对数据包进行处理。
    - SNAT 是在这里做的。
6. `Output Hook`（NF_INET_LOCAL_OUT）是 Linux Netfilter 在 IP 层定义的一个 Hook 点，它的作用是处理由 Linux 本机产生、准备通过网络发送出去的 IP 数据包。

## 基本使用

从上一节，可以看到，我只强调了 hook 点。

我完全没有提 family, table, chain, rule 这些概念。如果是从 iptables 过来的人，必然会提四表五链，这样的概念。**其实，这些概念不是特别重要，最重要的就是 hook 点的位置，它决定在什么位置, 应用这些规则**。

但是，这些概念，还是必须知道的，否则没有办法写这些规则。下面给出最简洁的逻辑:

1. family 决定选择哪一套网络处理路径。比如, inet 是ipv4 和 ipv6都处理; bridge 是处理二层流量。
2. table 是一个容器，用来存储链。Table 不决定数据包什么时候经过，也不决定数据包从哪里出去。
3. chain 里面存储了 rule, 指定它挂在哪个 Hook 上。不同的 chain 有不同的优先级。数据包经过 hook 点的时候，根据优先级，调用挂载在 hook 点的链，应用 chain 中的规则。

比如，使用 nftable 配置nat: 

```shell
# 使用 ip family，只处理 IPv4
nft add table ip nat

# NAT 类型的 Chain
## policy：决定 Base Chain 中没有匹配规则时如何处理。
nft 'add chain ip nat postrouting {
    type nat hook postrouting priority srcnat;
    policy accept;
}'

nft add rule ip nat postrouting oifname "eth0" masquerade
```

提一个有价值的问题：既然 family 已经决定了处理路径，hook 决定了执行位置，priority 决定了执行顺序，那么为什么还需要 type？

这是一个非常好的问题。我也不太清楚。

我把这个问题，和 kernel 作为上下文，丢给AI, AI 给我的回复, 仅供参考：

1. 一句话总结：family/hook/priority 回答"包在哪条路上、什么时候轮到这条链"; type 回答"这条链的包处理语义是什么"。(感觉是已有的family/hook/priority维度还不够，只好又添加了一个type)
2. type 有三种: filter, nat, route
    - filter 是最常用的类型，用于过滤数据包，没有什么特别的。
    - nat 依赖 Connection Tracking, 通常只有连接的第一个数据包执行 NAT 规则查找, 后续数据包使用 Connection Tracking 保存的 NAT 映射。
    - route 是比较特殊的类型。如果规则修改了影响路由决策的包头字段，内核会重新进行路由判断。

## 最后

1. 我不咋会写这些 nftables 规则，因为平时也不写。写的时候，找AI生成就好。
2. 在考虑使用 nftables 的时候，也要考虑下 ebpf 是不是更优的解决路径。