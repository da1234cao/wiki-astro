---
title: "Self-Hosting an Anki Sync Server"
date: "2024-09-04 17:34:57"
tags:
  - docker
  - software
---
# Installing the Software

## Setting Up the Anki Server

Reference: [anki-sync-server on Docker Hub](https://hub.docker.com/r/johngong/anki-sync-server)

```
docker run -d\
    --name=anki \
    -p 18080:18080 \
    -v /root/software/anki/data:/ankisyncdir \
    -e SYNC_USER1=da1234cao:3VbU9Q1qdu\
    -e SYNC_PORT=18080 \
    --restart unless-stopped \
    johngong/anki-sync-server:latest
```

## Installing the Anki Client

Download it from [Anki - powerful, intelligent flashcards](https://apps.ankiweb.net/).

## Anki Browser Add-on

The only add-on I have found comfortable to use is [Online Dictionary Helper (ODH)](https://www.laohuang.net/20180213/online-dictionary-helper/).

The add-on includes a ready-made template after installation. I have also uploaded a copy here.

ODH_Template
Download

# Appendix

```

```
