---
title: "Using eBPF in Go Projects"
date: "2025-06-08 09:05:13"
tags:
  - ebpf
  - network
---

# Introduction

Writing eBPF is difficult when the relevant kernel path is unfamiliar. A program may fail verification or load successfully but behave unexpectedly. This article assumes some experience with C eBPF and focuses on compiling and managing eBPF programs from Go, rather than on a particular kernel feature. The workflow is similar to [libbpf-bootstrap](https://github.com/libbpf/libbpf-bootstrap).

The main tasks are compiling the eBPF object, loading and attaching programs, and interacting with maps. References include the [cilium/ebpf getting-started guide](https://github.com/cilium/ebpf/blob/main/docs/ebpf/guides/getting-started.md) and the [bpf2go overview](https://blog.spoock.com/2023/09/02/eBPF-bpf2go/). The companion [hello-world sample](https://github.com/da1234cao/ebpf-tutorial/tree/laboratory/go-hello) contains the full source.

## Create and build the Go project

Initialize a Go module with a repository-style module path:

```sh
go mod init github.com/da1234cao/ebpf-tutorial/go-hello
go get github.com/cilium/ebpf
```

The example Makefile generates `vmlinux.h` from the running kernel's BTF data with `bpftool`, compiles the eBPF C source, and builds the Go program. `bpf2go` is invoked through a `go:generate` directive such as:

```go
//go:generate go run github.com/cilium/ebpf/cmd/bpf2go -tags linux -target native counter counter.c -- -I./
```

The generated Go bindings embed the compiled ELF object and expose its programs and maps through typed fields. Use the kernel BTF file at `/sys/kernel/btf/vmlinux` when generating the matching kernel type definitions.

## Load, attach, and use a map

The Go program removes the memlock limit on older kernels, loads generated objects, looks up the target network interface, and attaches the XDP program:

```go
if err := rlimit.RemoveMemlock(); err != nil {
    log.Fatal(err)
}
var objects counterObjects
if err := loadCounterObjects(&objects, nil); err != nil {
    log.Fatal(err)
}
defer objects.Close()

iface, err := net.InterfaceByName(ifname)
if err != nil {
    log.Fatal(err)
}
attached, err := link.AttachXDP(link.XDPOptions{
    Program: objects.CountPackets,
    Interface: iface.Index,
})
if err != nil {
    log.Fatal(err)
}
defer attached.Close()
```

The example polls a map once a second to read a packet counter, then exits cleanly on an interrupt. Closing the loaded objects and link detaches the program and releases resources. The full sample also shows signal handling and error checks.

## Build and run

Run the Makefile target to generate kernel headers and eBPF bindings, then build and start the binary with an interface name:

```sh
make build
sudo ./hello --interface=ens33
```

The sample prints the packet count as traffic arrives. This is intentionally a small example; the companion repository also contains a TCP lifecycle tracer. The practical takeaway is to learn the Go loading and attachment lifecycle, then investigate verifier and kernel behavior as the eBPF program grows.
