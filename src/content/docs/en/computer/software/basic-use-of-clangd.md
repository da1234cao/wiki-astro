---
title: "A Basic Introduction to clangd"
date: "2026-04-12 12:01:46"
tags:
  - software
---
# Introduction

Cursor cannot use Microsoft's [C/C++ extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode.cpptools). Without it, browsing C and C++ source is inconvenient. A colleague recommended the [clangd extension](https://marketplace.visualstudio.com/items?itemName=llvm-vs-code-extensions.vscode-clangd). I find clangd useful, so these are my notes.

# Basic usage

See clangd's [getting-started guide](https://clangd.llvm.org/installation). Setup has three steps: install clangd, install its editor extension, and tell it how the project is compiled.

## Install clangd

```text
root@rocky-02 ~/w/3rd# clangd --version
clangd version 19.1.7 (RESF 19.1.7-1.el9)
Features: linux
Platform: x86_64-unknown-linux-gnu; target=x86_64-redhat-linux-gnu
```

## Install the editor extension

Search for and install the clangd extension in Cursor. Make sure the Microsoft C/C++ extension is not installed because their features conflict.

## Configure the project

clangd needs to know how the project is compiled. For example, a simple CMake project might contain:

```cpp
#include <iostream>
int main() {
  std::cout << "Hello, World!" << std::endl;
  return 0;
}
```

```cmake
CMAKE_MINIMUM_REQUIRED(VERSION 3.20)
PROJECT(demo VERSION 1.0.0 LANGUAGES CXX)
ADD_EXECUTABLE(${PROJECT_NAME} main.cpp)
```

Enable [`CMAKE_EXPORT_COMPILE_COMMANDS`](https://cmake.org/cmake/help/latest/variable/CMAKE_EXPORT_COMPILE_COMMANDS.html) to generate `compile_commands.json`. This is a [JSON Compilation Database](https://clang.llvm.org/docs/JSONCompilationDatabase.html): it records each source file's full compile command and is central to code-analysis tools.

```sh
mkdir build && cd build
cmake .. -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
make
```

clangd looks for `compile_commands.json` in the source file's parent directory and in a `build/` subdirectory. For `$SRC/gui/window.cpp`, it searches `$SRC/gui/`, `$SRC/gui/build/`, `$SRC/`, `$SRC/build/`, and similar locations.

# How vscode-clangd and clangd work together

## Language Server Protocol

A [Language Server](https://learn.microsoft.com/en-us/visualstudio/extensibility/language-server-protocol?view=visualstudio) lets an editor (client) communicate with an analysis tool (server) using LSP. It provides completion, diagnostics, go-to-definition, and refactoring. The VS Code extension starts and manages an external language-server process; they communicate through JSON-RPC. The same server can work with editors such as Vim and Emacs.

## The extension starts clangd

clangd is the language server. The `vscode-clangd` extension starts clangd and can pass it command-line options. Defaults are usually enough. If `compile_commands.json` is outside the search path, specify its location.

![Relationship between vscode-clangd and clangd](../../../assets/2026-04-12-1.png)

![clangd configuration in VS Code](../../../assets/2026-04-12-2.png)

# More clangd tips

## Capture build commands with Bear

`CMAKE_EXPORT_COMPILE_COMMANDS` only records targets built through CMake's native rules such as `add_library` and `add_executable`. A compiler invoked from `add_custom_command`, as in [`FindBpfObject.cmake`](https://github.com/libbpf/libbpf-bootstrap/blob/master/tools/cmake/FindBpfObject.cmake), may be missing. [Bear](https://github.com/rizsotto/Bear) uses `LD_PRELOAD` to intercept process execution during a build, then writes compiler calls to `compile_commands.json`:

```sh
bear -- make
```

## Configuration

`.clangd` is YAML and can adjust commands from `compile_commands.json`. Here `.` means the build directory, not the source directory:

```yaml
CompileFlags:
  Add: [-I.]
```

This adds `-I.` to a command such as `clang xxx.c`. Most projects do not need custom settings; see the [clangd configuration guide](https://clangd.llvm.org/config) when you do.

# Other options

## CodeLLDB

Without the Microsoft C/C++ extension, use [CodeLLDB](https://marketplace.visualstudio.com/items?itemName=vadimcn.vscode-lldb) to debug. The extension has a lightweight frontend and a platform-specific debugger backend. The first use downloads the backend, which can be slow or stall; see [this CodeLLDB issue](https://github.com/vadimcn/codelldb/issues/805) and [an offline installation guide](https://blog.51cto.com/u_15707179/5442598).

![Downloading the CodeLLDB platform package](../../../assets/2026-04-12-3.png)

## C/C++ for Cursor

You can install the [C/C++ for Cursor extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode.cpptools). Cursor downloads clangd, CodeLLDB, and CMake Tools. clangd still provides IntelliSense. I tried debugging with the C/C++ extension after disabling CodeLLDB, and it worked.

![C/C++ for Cursor](../../../assets/2026-04-12-4.png)
