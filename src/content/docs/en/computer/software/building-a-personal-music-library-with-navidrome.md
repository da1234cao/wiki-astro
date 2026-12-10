---
title: "Building a Personal Music Library with Navidrome"
date: "2024-09-01 17:38:41"
tags:
  - docker
  - software
---
# Set up Navidrome

See [Installing Navidrome with Docker](https://www.navidrome.org/docs/installation/docker/). Create `docker-compose.yml` with the following content:

```yaml
version: "3"
services:
  navidrome:
    image: deluan/navidrome:latest
    user: 0:0 # should be owner of volumes
    ports:
      - "4533:4533"
    restart: unless-stopped
    environment:
      # Optional: put your config options customization here. Examples:
      ND_SCANSCHEDULE: 1h
      ND_LOGLEVEL: error
      ND_SESSIONTIMEOUT: 720h
      ND_BASEURL: ""
      ND_ENABLESHARING: true
      ND_LASTFM_LANGUAGE: "zh"
      ND_LASTFM_APIKEY: xxx
      ND_LASTFM_SECRET: xxx
      ND_UIWELCOMEMESSAGE: "username/password:guest/guest"
    volumes:
      - "/root/software/navidrome/data:/data" # your path
      - "/root/software/navidrome/music:/music:ro" # your path
```

Pull the image and start the container:

```sh
docker-compose up -d
```

# Prepare your music

## Find music

These sites can be used to search for and download music:

- [XMSJ music search](http://www.xmsj.org/)
- [MyFreeMP3](https://tool.liumingye.cn/music/#/)
- [Gequbao](https://www.gequbao.com/)

## Tag music

For local tagging, see [Music Tag for PC](https://www.cnblogs.com/vinlxc/p/11347744.html).

## Upload music

Add the server's music directory as a Syncthing shared folder. See [Syncing a Windows directory to a Linux server with Syncthing](https://da1234cao.blog.csdn.net/article/details/131426621).

# Clients

I use an Android phone, so I only looked for Android apps. See the [Navidrome client overview](https://www.navidrome.org/docs/overview/). I like [Tempo](https://github.com/CappielloAntonio/tempo#readme).
