---
title: "Introduction to ONIE"
date: "2024-10-30 22:06:43"
tags:
  - linux
---
# Introduction

See the [official documentation](https://opencomputeproject.github.io/onie/overview/index.html) for details. These notes are only a brief overview.

# What Is ONIE?

- ONIE (Open Network Install Environment) consists of a bootloader, the Linux kernel, and BusyBox. It can be thought of as a small Linux operating system.
- This small operating system takes control of the basic hardware.

![](../../../assets/2024-10-30.png)

# What Is ONIE Used For?

- A network device may ship with a proprietary operating system installed. Replacing it later can be inconvenient.
- ONIE is installed on the network hardware and makes it easier to install a different operating system later.

# Is It Difficult to Port ONIE to Your Network Hardware?

- You need to build a kernel that supports your network hardware.
- This is difficult for an ordinary developer. It is much easier if your company has kernel developers.

This content is licensed under a [Creative Commons Attribution 4.0 International license](https://creativecommons.org/licenses/by/4.0/).
