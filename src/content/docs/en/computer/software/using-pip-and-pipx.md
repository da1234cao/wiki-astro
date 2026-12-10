---
title: "Using pip and pipx"
date: "2024-11-10 11:54:08"
tags:
  - python
---
# Introduction

On Ubuntu 24, running pip to install a program or dependency may produce this message:

```text
root@virtualbox ~ [1]# pip install pycowsay

error: externally-managed-environment

× This environment is externally managed
╰─> To install Python packages system-wide, try apt install
    python3-xyz, where xyz is the package you are trying to
    install.

    If you wish to install a non-Debian-packaged Python package,
    create a virtual environment using python3 -m venv path/to/venv.
    Then use path/to/venv/bin/python and path/to/venv/bin/pip. Make
    sure you have python3-full installed.

    If you wish to install a non-Debian packaged Python application,
    it may be easiest to use pipx install xyz, which will manage a
    virtual environment for you. Make sure you have pipx installed.

    See /usr/share/doc/python3.12/README.venv for more information.

note: If you believe this is a mistake, you can override it with --break-system-packages,
      at the risk of breaking your Python installation or OS.
hint: See PEP 668 for the detailed specification.
```

I looked at [PEP 668](https://peps.python.org/pep-0668/). I do not understand every detail, but it is not necessary to understand every reason behind a bad practice before following the recommended approach:

- To install a system package, try `apt install python3-xyz`.
- To install a library that is not packaged by Debian, create a virtual environment with `python3 -m venv` and use that environment's Python and pip.
- To install a Python application, use pipx, which creates and manages an isolated virtual environment.

# pip vs. pipx

See [the Python Packaging User Guide on pipx](https://packaging.python.org/en/latest/guides/installing-stand-alone-command-line-tools/) and [this comparison of pipx and venv](https://stackoverflow.com/questions/78229687/what-is-the-difference-between-pipx-and-using-pip-install-inside-a-virtual-envir).

- Use pipx to install an application into a globally available command while keeping its dependencies isolated.
- Use pip to install libraries, or to install anything inside a virtual environment.

# `pip install` vs. `python -m pip install`

References: [the difference between `pip install` and `python -m pip install`](https://stackoverflow.com/questions/25749621/whats-the-difference-between-pip-install-and-python-m-pip-install) and [why to use `python -m pip`](https://snarky.ca/why-you-should-use-python-m-pip/).

Prefer `python -m pip install`. It ensures that pip belongs to the Python version you intended. Inside a virtual environment, both forms point to the same environment.

# Using a different Python version

The Python version in a `venv` is the one used to create it. To make an environment with another version, install that Python version first.

I used to choose [pyenv](/en/computer/software/python-version-management-with-pyenv/), but with network restrictions in China I now prefer installing the needed Python versions first, then creating virtual environments.

## Install another Python version on Ubuntu

See [this Ask Ubuntu discussion about the deadsnakes PPA](https://askubuntu.com/questions/1398568/installing-python-who-is-deadsnakes-and-why-should-i-trust-them):

```sh
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt install python3.9
```

## Install another Python version on Rocky Linux

The default repositories may already provide the version you need; see [available Python 3.12 packages](https://pkgs.org/download/python3.12). For example, Rocky Linux 8.10 offered Python 3.12.6 from AppStream.

This content is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
