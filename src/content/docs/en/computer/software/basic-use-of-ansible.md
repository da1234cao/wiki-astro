---
title: "A Basic Introduction to Ansible"
date: "2024-11-07 21:56:00"
tags:
  - linux
---
# Introduction

Installing dependencies for a large C project can be a pain:

1. The project may not list all required libraries, so you discover them one build error at a time.
2. Common Linux environments are Debian-based and CentOS/RHEL-based, and package names often differ. Some packages require additional repositories or manual downloads.
3. A well-organized project may provide a command or script to install dependencies, but how can this be done more cleanly?

I recently learned about Ansible, which can set up many machines with one command. It can also set up the current host and save us from writing shell scripts by hand.

![](../../../assets/2024-11-07.png)

# Basic Ansible usage

See the [Ansible getting-started guide](https://docs.ansible.com/ansible/latest/getting_started/index.html) and the [installation guide](https://docs.ansible.com/ansible/latest/installation_guide/index.html).

## Install Ansible

In China, you can configure pip to use the Tsinghua package mirror. Installing Ansible globally with pip may produce a warning; a virtual environment works, but `pipx` is easiest:

```sh
# Optional: use a nearby Python package index.
# python3 -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple --upgrade pip

# One option is a virtual environment:
# dnf install python3.12
# python3.12 -m venv python312_venv
# source python312_venv/bin/activate
# python3 -m pip install ansible

# The simplest option for a CLI application is pipx.
pipx install --include-deps ansible
```

## Create an inventory

An inventory records host locations so one command can manage many systems. It supports INI and YAML; I prefer YAML. See [building an inventory](https://docs.ansible.com/ansible/latest/getting_started/get_started_inventory.html) and the [inventory guide](https://docs.ansible.com/ansible/latest/inventory_guide/intro_inventory.html).

```yaml
myhosts:
  hosts:
    virtualbox-ubuntu24-02:
      ansible_host: 10.0.2.4
      ansible_port: 22
      ansible_user: root
```

`myhosts` is a custom group; `virtualbox-ubuntu24-02` is the host's inventory name. `ansible_host` is the hostname or address, `ansible_port` is the SSH port (default 22), and `ansible_user` is the login name. See the documentation for more connection options.

Check the inventory and ping the hosts:

```sh
ansible-inventory -i inventory.yaml --list
ansible myhosts -m ping -i inventory.yaml
```

## Create a playbook

A playbook is a YAML automation plan that configures managed hosts. See [creating a playbook](https://docs.ansible.com/ansible/latest/getting_started/get_started_playbook.html) and the [playbook guide](https://docs.ansible.com/ansible/latest/playbook_guide/index.html).

This example installs the `sl` package on every host in `myhosts` using the [`ansible.builtin.apt` module](https://docs.ansible.com/ansible/latest/collections/ansible/builtin/apt_module.html):

```yaml
- name: My first play
  hosts: myhosts
  tasks:
   - name: install sl
     ansible.builtin.apt:
       name: sl
       state: present
```

Apply it with:

```sh
ansible-playbook -i inventory.yaml playbook-1.yaml
```

The local host must be able to SSH to the inventory hosts without a password.

# Install packages locally

Ansible was designed to configure several remote machines, but it can also target `localhost`:

```yaml
- name: My first play
  hosts: localhost
  tasks:
   - name: install sl
     ansible.builtin.apt:
       name: sl
       state: present
```

# Conclusion

Ansible's strength is configuring multiple machines at once. For one machine, it may be more complexity than a shell command needs. Conceptually, Ansible resembles a Dockerfile: both describe how to place and configure content in another filesystem.

# Further reading

- [Ansible documentation](https://docs.ansible.com/ansible/latest/index.html)
- [Ansible basic concepts](https://docs.ansible.com/ansible/latest/getting_started/basic_concepts.html)

# Appendix: run different tasks on different distributions

See [Ansible conditionals](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_conditionals.html) and [importing tasks](https://docs.ansible.com/ansible/latest/collections/ansible/builtin/import_tasks_module.html).

```yaml
# playbook.yaml
---
- name: My first play
  hosts: localhost
  tasks:
    - name: Include tasks for Debian-based systems
      include_tasks: playbook-ubuntu.yaml
      when: ansible_facts['distribution'] == "Ubuntu"

    - name: Include tasks for RHEL-based systems
      include_tasks: playbook-rhel.yaml
      when: ansible_facts['distribution'] == "RedHat"

# playbook-ubuntu.yaml
---
- name: Task for Ubuntu/Debian
  apt:
      name: sl
      state: present

# playbook-rhel.yaml
---
- name: Task for RHEL-based systems
  yum:
      name: sl
      state: present
```
