---
title: "Using dae and Building It from Source"
date: "2025-05-31 18:34:31"
tags:
  - ebpf
---

# Using dae

[dae](https://github.com/daeuniverse/dae/tree/main) is an eBPF-based, high-performance transparent proxy for Linux. The installation notes below reflect one Ubuntu 24.04 setup; consult the project's [quick start guide](https://github.com/daeuniverse/dae/blob/main/docs/en/README.md) for current platform support.

## Install dae

Some distributions provide a package. The dae project also publishes an installer. Review its documentation before running an installer with elevated privileges:

```sh
sudo sh -c "$(wget -qO- https://github.com/daeuniverse/dae-installer/raw/main/installer.sh)" @ install
```

I cloned the installer repository and ran its help and install commands:

```sh
git clone https://github.com/daeuniverse/dae-installer.git
cd dae-installer
./installer.sh help
sudo ./installer.sh install
```

The version installed in this example was `v0.9.0`. The installer reported the service and configuration file paths. Start and enable the service with systemd, and restrict access to the root-owned configuration:

```sh
sudo systemctl start dae.service
sudo systemctl enable dae.service
sudo chmod 600 /usr/local/etc/dae/config.dae
systemctl show -p FragmentPath dae.service
```

## Configuration

This is an example configuration. Refer to the project's [configuration documentation](https://github.com/daeuniverse/dae/tree/main/docs/en/configuration) for the meaning and supported values of each field.

```text
global {
    lan_interface: ens33
    wan_interface: auto
    log_level: info
    auto_config_kernel_parameter: true
    dial_mode: domain
    allow_insecure: false
}

subscription {
}

node {
    ladder: 'xxx'
}

group {
    self_proxy {
        policy: fixed(0)
    }
}

dns {
  upstream {
    alidns: 'udp://dns.alidns.com:53'
    googledns: 'tcp+udp://dns.google:53'
  }
  routing {
    request {
      qname(geosite:cn) -> alidns
      fallback: googledns
    }
    response {
        upstream(googledns) -> accept
        fallback: accept
    }
  }
}

routing {
    pname(NetworkManager) -> direct
    dip(geoip:private) -> direct
    ip(geoip:cn) -> direct
    domain(geosite:cn) -> direct
    fallback: self_proxy
}
```

To proxy traffic originating on the local host, configure `wan_interface`. This option requires Linux kernel 5.17 or newer. In my tests, Ubuntu 24.04 used kernel `6.8.0-60-generic`, while Rocky Linux 9.5 used `5.14.0-503.14.1.el9_5.x86_64`; the latter is below that requirement.

# Build dae from source

The upstream [build-from-source guide](https://github.com/daeuniverse/dae/blob/main/docs/en/user-guide/build-by-yourself.md) is the canonical reference. Configure a Go module proxy if downloads are unreliable, then install the build dependencies, clone the repository, initialize submodules, and build:

```sh
go env -w GOPROXY=https://goproxy.cn,direct
sudo apt install clang llvm golang-go make
git clone https://github.com/daeuniverse/dae.git
cd dae
git submodule update --init
make
```

## Debug dae in VS Code

The default build strips symbols and debug information. For a local debug build, remove `-trimpath`, `-s`, and `-w` from the Makefile's build flags and add `-gcflags="all=-N -l"`. These flags retain paths and debug data and disable optimizations that can make stepping through code confusing. Build with:

```sh
make NOSTRIP=y
```

Install the [Go extension for VS Code](https://code.visualstudio.com/docs/languages/go), which uses Delve, then create a Go launch configuration. For example:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "dae",
      "type": "go",
      "request": "launch",
      "mode": "exec",
      "program": "${workspaceFolder}/dae",
      "cwd": "${workspaceFolder}",
      "args": ["run", "-c", "/usr/local/etc/dae/config.dae"],
      "stopOnEntry": true,
      "console": "integratedTerminal"
    }
  ]
}
```

The original notes were written during the Dragon Boat Festival while trying the setup hands-on.
