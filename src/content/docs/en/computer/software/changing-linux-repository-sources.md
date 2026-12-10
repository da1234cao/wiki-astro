---
title: "Changing Linux Repository Mirrors"
date: "2025-06-20 19:31:00"
tags:
  - linux
---
# Rocky Linux

## Rocky Linux 9: use the Alibaba mirror

References: [Alibaba's Rocky Linux mirror](https://developer.aliyun.com/mirror/rockylinux/) and [a guide to Rocky Linux and EPEL mirrors](https://www.cnblogs.com/sysin/p/18256194).

```sh
cp -a /etc/yum.repos.d /etc/yum.repos.d.bak/

sed -i 's|^mirrorlist=|#mirrorlist=|g' /etc/yum.repos.d/rocky*.repo
sed -i 's|^#baseurl=http://dl.rockylinux.org/$contentdir|baseurl=https://mirrors.aliyun.com/rockylinux|g' /etc/yum.repos.d/rocky*.repo

sed -i 's|^metalink|#metalink|g' /etc/yum.repos.d/epel*.repo
sed -i 's|^#baseurl=https://download.example/pub|baseurl=https://mirrors.aliyun.com/|g' /etc/yum.repos.d/epel*.repo

# Rocky 9.5 adds epel-cisco-openh264.repo, which has no mirror; leave it out.
# sed -i 's|^#baseurl=https://download.example/pub|baseurl=https://mirrors.aliyun.com/|g' /etc/yum.repos.d/epel{,-testing}.repo
```

# Ubuntu

## Ubuntu 24.04: use the Tsinghua mirror

References: the [Tsinghua Ubuntu mirror guide](https://mirrors.tuna.tsinghua.edu.cn/help/ubuntu/) and [a guide for Ubuntu 24.04, including ARM64](https://blog.csdn.net/qq_37344125/article/details/138841559).

Back up the configuration first:

```sh
cp /etc/apt/sources.list.d/ubuntu.sources /etc/apt/sources.list.d/ubuntu.sources.bak
```

Then replace the contents of `ubuntu.sources`:

```text
vim /etc/apt/sources.list.d/ubuntu.sources

Types: deb
URIs: https://mirrors.tuna.tsinghua.edu.cn/ubuntu
Suites: noble noble-updates noble-backports
Components: main restricted universe multiverse
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg

Types: deb
URIs: http://security.ubuntu.com/ubuntu/
Suites: noble-security
Components: main restricted universe multiverse
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg
```
