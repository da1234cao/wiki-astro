---
title: "Setting Up a DOS Game Server"
date: "2024-09-27 14:15:00"
tags:
  - docker
  - software
---
References:

- [A fun Docker project: set up a retro Chinese DOS games site in 10 minutes, with up to 1,898 games](https://blog.laoda.de/archives/docker-compose-install-chinese-dos-games)
- [rwv/chinese-dos-games: Chinese DOS game collection](https://github.com/rwv/chinese-dos-games)

Create a `docker-compose.yml` file:

```
version: '3.9'
services:
    dosgame-web-docker:
        image: 'oldiy/dosgame-web-docker:latest'
        container_name: dosgame
        restart: unless-stopped
        ports:
            - '18090:262'
        #volumes:
        #  - '/root/software/dos_games/chinese-dos-games:/app/static/games'
```

Pull the image and start the container:

```
docker-compose up -d
```
