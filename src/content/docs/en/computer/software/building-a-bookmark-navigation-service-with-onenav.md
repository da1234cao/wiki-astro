---
title: "Setting Up a Bookmark Navigation Page with OneNav"
date: "2024-09-20 17:39:23"
tags:
  - software
---
# Introduction

After searching for bookmark navigation software, I settled on OneNav. These blog posts provide related background:

- [Set up a lightweight, attractive, privacy-first bookmark page in 10 minutes — Flare](https://makifx.com/1240.html)
- [soulteary/docker-flare](https://github.com/soulteary/docker-flare)
- [huluohu.com/posts/1085](https://www.huluohu.com/posts/1085/)
- [helloxz/onenav](https://github.com/helloxz/onenav?tab=readme-ov-file)

# Setting Up OneNav

```
docker image pull helloz/onenav:latest
```

Start it with `docker-compose`:

```
version: '3.9'
services:
  onenav:
    image: helloz/onenav:latest
    restart: unless-stopped
    container_name: onenav
    volumes:
      - /root/software/onenav/data:/data/wwwroot/default/data
    ports:
      - 5005:80
```
