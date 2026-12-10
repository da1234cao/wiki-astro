---
title: "Installing and Configuring x-ui"
date: "2024-09-01 11:36:48"
tags:
  - docker
  - software
---
# Installing x-ui

References: [vaxilu/x-ui on GitHub](https://github.com/vaxilu/x-ui), an xray panel supporting multiple protocols and users, and [enwaiax/x-ui on Docker Hub](https://hub.docker.com/r/enwaiax/x-ui).

```
mkdir x-ui && cd x-ui
wget https://raw.githubusercontent.com//chasing66/x-ui/main/docker-compose.yml
docker-compose up -d
```

# Using x-ui

There are many tutorials online. The software is well made; most of the basic usage is easy to figure out by clicking through the interface.

# Appendix

## Installing docker-compose

The `docker-compose` package installed from Ubuntu 24's package manager depends on some Python packages and fails when run. It appears not to be packaged as a standalone binary, so install it manually:

Reference: [Overview of installing Docker Compose | Docker Docs](https://docs.docker.com/compose/install/)

```
curl -SL https://github.com/docker/compose/releases/download/v2.29.2/docker-compose-linux-x86_64 -o /usr/local/bin/docker-compose

chmod u+x /usr/local/bin/docker-compose
```
