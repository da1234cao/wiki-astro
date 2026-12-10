---
title: "Introduction to SELinux"
date: "2025-09-29 17:38:56"
tags:
  - linux
---
# Introduction

SELinux is an implementation of mandatory access control (MAC) that adds a security layer. SELinux policies define how users and processes may interact with files and other system objects.

> SELinux fundamentally answers the question: *May <subject> do <action> to <object>?* For example: *May a web server access files in users' home directories?*

# SELinux commands

## Check SELinux status

```text
root@localhost /e/selinux# sestatus
SELinux status:                 enabled
SELinuxfs mount:                /sys/fs/selinux
SELinux root directory:         /etc/selinux
Loaded policy name:             targeted
Current mode:                   enforcing
Mode from config file:          enforcing
Policy MLS status:              enabled
Policy deny_unknown status:     allowed
Memory protection checking:     actual (secure)
Max kernel policy version:      33
```

## Read SELinux logs

`ausearch` queries audit logs from the Linux audit framework (`auditd`):

```sh
# Check that the service is running.
systemctl status auditd.service

# Find failed and successful login attempts.
ausearch -m USER_LOGIN -sv no -i
ausearch -m USER_LOGIN -sv yes -i

# Show SELinux denials.
ausearch -m AVC,USER_AVC,SELINUX_ERR,USER_SELINUX_ERR -ts today
```

`sealert` diagnoses policy issues by parsing denial messages (usually `avc: denied`) from `/var/log/audit/audit.log` and presenting them more clearly:

```sh
dnf install setroubleshoot-server
sealert -l "*"
```

# Write a custom SELinux policy

See Red Hat's [quick start for custom SELinux policies](https://access.redhat.com/articles/6999267). A policy is a set of rules loaded into the kernel by SELinux user-space tools. The kernel checks access requests against those rules; by default, requests not covered by the loaded policy are denied.

A rule describes an interaction between a subject and a target resource:

```text
<rule type> <subject> <object>:<object class> <permissions>;
```

- **Subject:** The process label.
- **Object:** The label of the resource being accessed.
- **Object class:** For example, a directory or file.
- **Permissions:** The access being granted, such as read or write.

A standard custom policy can use these files:

- `<mypolicy>.te`: Rules and new types or domains used by the application.
- `<mypolicy>.fc`: File-context definitions that label application files.
- `<mypolicy>.if`: Interfaces that other policy modules can use to interact with this policy.

## Example: VPP policy

For examples, see [VPP's SELinux policy](https://github.com/FDio/vpp/tree/master/extras/selinux) and [a Grafana policy module](https://github.com/georou/grafana-selinux). The Grafana policy is hard for me to follow, so I will use VPP as the example.

```text
/etc/vpp(/.*)? gen_context(system_u:object_r:vpp_config_rw_t,s0)
```

This labels `/etc/vpp` and its contents with type `vpp_config_rw_t`:

- `system_u` is the SELinux user.
- `object_r` is the role.
- `vpp_config_rw_t` is the type label for VPP configuration files.
- `s0` is the MLS (Multi-Level Security) level.

```text
type vpp_config_rw_t;
files_config_file(vpp_config_rw_t)
read_files_pattern(vpp_t, vpp_config_rw_t, vpp_config_rw_t)
```

This declares the type, uses a policy macro to identify it as a configuration-file type, and grants the VPP process type `vpp_t` access to files with that label.

# Conclusion

Even from a distance, SELinux looks formidable. Unless I have to, I would rather not use it. References: Red Hat's [SELinux policy quick start](https://access.redhat.com/articles/6999267), the [RHEL 9 SELinux guide](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/index), and the [SELinux Notebook](https://github.com/SELinuxProject/selinux-notebook).
