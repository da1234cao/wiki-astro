---
title: "Introduction to Buildah"
date: "2024-11-02 15:43:27"
tags:
  - docker
  - software
---
# Introduction

At work I like to [run CI/CD jobs in Docker containers](https://gitlab.cn/docs/jh/ci/docker/using_docker_images.html). This often means building an image with the project's build environment, typically with [`docker buildx build`](https://docs.docker.com/reference/cli/docker/buildx/build/) inside a `docker:stable` image using [Docker-in-Docker](https://gitlab.cn/docs/jh/ci/docker/using_docker_build.html).

A colleague recommended [Buildah](https://buildah.io/). You can think of `buildah` as an alternative to `docker buildx build`. This note follows the [Buildah tutorial](https://github.com/containers/buildah/tree/main/docs/tutorials); see its official documentation for details.

# Basic usage

## Install

See the [Buildah installation guide](https://github.com/containers/buildah/blob/main/install.md). I installed it on the host:

```sh
sudo apt-get -y install buildah
buildah --help
A tool that facilitates building OCI images
```

You can also run Buildah from the [`buildah/buildah` container image](https://hub.docker.com/r/buildah/buildah).

## Build an image

Treat Buildah much like `docker build` and use the familiar [Dockerfile format](https://docs.docker.com/reference/dockerfile/):

```dockerfile
FROM rockylinux:9.3
CMD echo "Hello, World!"
```

Build, inspect, and run the image:

```sh
buildah build -f Dockerfile -t buildah-test:latest .
buildah images

# Buildah and Docker use different image stores, so push into Docker's store.
buildah push localhost/buildah-test:latest docker-daemon:localhost/buildah-test:latest
docker images
docker run localhost/buildah-test:latest
Hello, World!
docker ps -a
docker rm frosty_curie
docker image rm localhost/buildah-test
```

Buildah can also create a working container directly. First use `buildah from`, then run commands inside that container:

```sh
# This fails because the image is not a working container yet.
buildah run localhost/buildah-test:latest bash
Error: reading build container "localhost/buildah-test:latest": container not known

buildah from localhost/buildah-test:latest
buildah-test-working-container
buildah containers
buildah run buildah-test-working-container bash
buildah rm buildah-test-working-container
buildah rmi localhost/buildah-test
```

# Conclusion

For everyday questions, I can ask ChatGPT after learning the basics. We tried Buildah because Docker-in-Docker builds sometimes fail with errors such as [this Stack Overflow report](https://stackoverflow.com/questions/78259953/error-during-connect-post-http-docker2375-v1-24-auth-dial-tcp-lookup-doc) and [this GitLab forum thread](https://forum.gitlab.com/t/error-during-connect-post-http-docker-2375-v1-40-auth-dial-tcp-lookup-docker-on-x-x-x-x-no-such-host/99937), though those errors can be fixed. Perhaps it is better to avoid Docker-in-Docker and build images directly on the host, or use Buildah.

This content is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
