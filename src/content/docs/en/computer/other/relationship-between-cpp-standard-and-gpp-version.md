---
title: "How the C++ Standard Relates to the g++ Version"
date: "2026-02-12 19:50:09"
tags:
  - c++
---
# Introduction

When I recently built [CS144/minnow](https://github.com/CS144/minnow), I got this error:

```text
cs144/util/debug.hh:3:10: fatal error: format: No such file or directory
    3 | #include <format>
```

With help from AI, the fix was simple: switch to a newer GCC toolset.

```sh
# Current g++ version.
g++ --version
g++ (GCC) 11.5.0 20240719 (Red Hat 11.5.0-11)

# Switch to a newer g++.
scl enable gcc-toolset-14 bash
g++ --version
g++ (GCC) 14.2.1 20250110 (Red Hat 14.2.1-7)
```

Why did upgrading g++ solve the problem?

# The C++ standard and the g++ version

A compiler must implement the C++ language standard. There are several C++ compilers, including [GCC](https://gcc.gnu.org/), [Clang](https://clang.llvm.org/get_started.html), and [Visual C++](https://visualstudio.microsoft.com/vs/community/).

On my machine, g++ 11 and g++ 14 use the same default C++ standard, despite the compiler version difference:

```text
# g++ 11 defaults to C++17.
root@localhost ~/w/s/cs144 (main)# g++ --version
g++ (GCC) 11.5.0 20240719 (Red Hat 11.5.0-11)
...
root@localhost ~/w/s/cs144 (main)# g++ -dM -E -x c++ /dev/null | grep -F __cplusplus
#define __cplusplus 201703L

# g++ 14 also defaults to C++17.
root@localhost ~/w/s/c/build (main)# scl enable gcc-toolset-14 fish
root@localhost ~/w/s/c/build (main)# g++ --version
g++ (GCC) 14.2.1 20250110 (Red Hat 14.2.1-7)
...
root@localhost ~/w/s/c/build (main)# g++ -dM -E -x c++ /dev/null | grep -F __cplusplus
#define __cplusplus 201703L
```

The build explicitly requested a C++ standard:

```cmake
set (CMAKE_CXX_STANDARD 23)
```

The [`<format>` library](https://en.cppreference.com/w/cpp/utility/format.html) was introduced in C++20, so the selected standard must be at least C++20. However, the [compiler support table](https://en.cppreference.com/w/cpp/compiler_support.html) shows that GCC's libstdc++ started supporting the formatting feature P0645R10 in GCC 13. `libstdc++` is the C++ standard library implementation that provides `<format>`, so the compiler and library must be new enough as well.

The conclusions are:

- There is no one-to-one mapping between the g++ release and the C++ standard. GCC continues to implement standard features over time.
- A standard includes many features, and each GCC release implements a different subset.
- To use a new feature, the selected language standard must require it and the g++/libstdc++ version must implement it.

# Persistently switch GCC versions

On Rocky Linux 9, add the toolset activation to `~/.bashrc`:

```sh
# vim ~/.bashrc
source /opt/rh/gcc-toolset-14/enable
```

GCC is split into packages. Install the specific components you need. For example, `dnf search gcc-toolset-14` lists packages such as the runtime, GCC and G++ compilers, binutils, and development libraries for sanitizers and libstdc++.
