---
title: "Using Vagrant"
date: "2024-11-03 10:44:57"
tags:
  - linux
  - software
---
# Introduction

Use Docker when you need an isolated filesystem. When you need a test environment with its own kernel, you might create a VM with VirtualBox. I came across [Vagrant](https://www.vagrantup.com/) in the [Progressive VPP tutorial](https://fd.io/docs/vpp/v2101/gettingstarted/progressivevpp/settingupenvironment). It can create virtual environments quickly, so I decided to try it.

# Basic usage

References: [Vagrant Quick Start](https://developer.hashicorp.com/vagrant/tutorials/getting-started) and [a Vagrant tutorial](https://blog.csdn.net/m0_50546016/article/details/119176009). See the [installation guide](https://developer.hashicorp.com/vagrant/docs/installation).

## Install VirtualBox

See [installing VirtualBox on Debian 12](https://www.linuxtechi.com/how-to-install-virtualbox-on-debian/), [VirtualBox Linux downloads](https://www.virtualbox.org/wiki/Linux_Downloads), and [installing VirtualBox 7.1 on Ubuntu 24.04](https://linuxiac.com/how-to-install-virtualbox-on-ubuntu-24-04-lts/).

```sh
sudo apt install curl wget gnupg2 lsb-release -y
curl -fsSL https://www.virtualbox.org/download/oracle_vbox_2016.asc | sudo gpg --dearmor -o /etc/apt/trusted.gpg.d/vbox.gpg
curl -fsSL https://www.virtualbox.org/download/oracle_vbox.asc | sudo gpg --dearmor -o /etc/apt/trusted.gpg.d/oracle_vbox.gpg

echo "deb [arch=amd64] http://download.virtualbox.org/virtualbox/debian $(lsb_release -cs) contrib" | sudo tee /etc/apt/sources.list.d/virtualbox.list

sudo apt update
# sudo apt install linux-headers-$(uname -r) dkms -y
sudo apt install virtualbox-7.0 -y
```

## Install Vagrant

```sh
wget -O- https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update && sudo apt install vagrant

vagrant --version
Vagrant 2.4.1
```

## Initialize a project

Rather than building a VM from scratch, which is slow and tedious, Vagrant clones a base image called a **box**. Here I use `hashicorp/bionic64` (Ubuntu 18.04). Find other boxes in the [Vagrant Cloud catalog](https://vagrantcloud.com/boxes/search).

```sh
vagrant init hashicorp/bionic64
```

This creates a `Vagrantfile`. The generated file includes examples for forwarding ports, private and public networks, synced folders, provider-specific VirtualBox settings, and shell provisioning. For example, set `config.vm.box = "hashicorp/bionic64"` to select the box.

## Start the environment

```sh
vagrant up
```

Vagrant imports the box, creates a VM, and waits for it to boot. It may replace the box's insecure SSH key with a new key. It also warns if the guest additions version differs from the installed VirtualBox version; shared folders can be affected in some cases.

Once it is running, use these commands:

```sh
vagrant --help
vagrant status
vagrant ssh-config

# Run this from the project directory; .vagrant/ contains the connection details and keys.
vagrant ssh
```

## Other operations

```sh
# See more commands with vagrant help.

# Exit the VM (or press Ctrl+D).
logout

# Destroy the VM.
vagrant destroy

# List boxes.
vagrant box list
```

This content is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
