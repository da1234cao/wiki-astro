---
title: "Using Cloudflare as a Docker Registry Mirror"
date: "2024-09-23 21:59:47"
tags:
  - docker
  - software
---
Reference: [cmliu/CF-Workers-docker.io](https://github.com/cmliu/CF-Workers-docker.io?tab=readme-ov-file), a Docker image proxy based on Cloudflare Workers. It forwards requests to Docker's official image registry to work around access restrictions and improve download speeds.

The mirror address is `docker.da1234cao.space`.

```
sudo mkdir -p /etc/docker
sudo tee /etc/docker/daemon.json <<-'EOF'
{
  "registry-mirrors": ["https://docker.da1234cao.space"]
}
EOF
sudo systemctl daemon-reload
sudo systemctl restart docker
```
