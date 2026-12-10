---
title: "Using UUIDs in C"
date: "2024-12-07 11:39:15"
tags:
  - c
---
# Introduction

A [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier) is a 128-bit identifier. A team recently asked me to include UUIDv7 values in uploaded data. The common C library, [libuuid](https://linux.die.net/man/3/libuuid), supports UUIDv1 and UUIDv4, but not UUIDv7. I could not find a well-known C library for UUIDv7, and did not want to implement it myself, so we agreed to use UUIDv4.

This note shows the basics of using UUIDs in C.

# Basic UUID usage

## UUID format

The canonical text form contains 32 hexadecimal digits in five groups separated by hyphens, for example `123e4567-e89b-12d3-a456-426655440000`. Its general shape is `xxxxxxxx-xxxx-Mxxx-Nxxx-xxxxxxxxxxxx`: `M` contains the four-bit version, and `N` contains the variant bits.

## A simple libuuid example

These APIs cover common tasks: generate a UUID, convert it to text, and inspect its type.

```c
#include <stdio.h>
#include <uuid/uuid.h>

int main(int argc, char *argv[]) {
  {
    uuid_t uuid;
    char uuid_str[37];
    int type;
    uuid_generate(uuid);
    uuid_unparse(uuid, uuid_str);
    type = uuid_type(uuid);
    printf("uuid: %s; type is:%d\n", uuid_str, type);
  }

  {
    uuid_t uuid;
    char uuid_str[37];
    int type;
    uuid_generate_time(uuid);
    uuid_unparse(uuid, uuid_str);
    type = uuid_type(uuid);
    printf("uuid: %s; type is:%d\n", uuid_str, type);
  }
}
```

Example output:

```
uuid: 6111b17f-e2fe-4f86-a57d-91a01fd8ba96; type is:4
uuid: 9c254a6c-b441-11ef-8ce2-080027be71f8; type is:1
```

# Generating UUIDv7

If I ever have to generate UUIDv7 in C, I will need to read [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html#variant_field) and learn from C++ UUID libraries such as [Boost.UUID](https://github.com/boostorg/uuid). For a quick, non-critical use, [UUIDv7 in 33 languages](https://antonz.org/uuidv7/#c) may help. I would rather not study the internals unless I have to.
