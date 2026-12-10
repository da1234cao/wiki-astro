---
title: "Managing Python Versions with pyenv"
date: "2024-08-27 19:33:09"
tags:
  - python
---
## Introduction

I do not use Python very often; mostly I write small scripts and tests. Python is not backward-compatible, which is fine, but switching between versions can be inconvenient.

There are two kinds of version switching to consider: changing the Python interpreter version, and changing package versions within the same interpreter. After looking around, I found pyenv the easiest to use.

## Install different Python versions with pyenv

References: [pyenv on GitHub](https://github.com/pyenv/pyenv) and [a pyenv guide](https://www.cnblogs.com/doublexi/p/15786911.html).

### Install pyenv

```sh
curl https://pyenv.run | bash

WARNING: seems you still have not added 'pyenv' to the load path.

# Load pyenv automatically by appending
# the following to
# ~/.bash_profile if it exists, otherwise ~/.profile (for login shells)
# and ~/.bashrc (for interactive shells) :

export PYENV_ROOT="$HOME/.pyenv"
[[ -d $PYENV_ROOT/bin ]] && export PATH="$PYENV_ROOT/bin:$PATH"
eval "$(pyenv init -)"

# Restart your shell for the changes to take effect.

# Load pyenv-virtualenv automatically by adding
# the following to ~/.bashrc:

eval "$(pyenv virtualenv-init -)"
```

### Configure Bash

If you use Bash, add the following to `~/.bashrc` based on the installer output, then reload Bash:

```sh
export PYENV_ROOT="$HOME/.pyenv"
[[ -d $PYENV_ROOT/bin ]] && export PATH="$PYENV_ROOT/bin:$PATH"
eval "$(pyenv init -)"
eval "$(pyenv virtualenv-init -)"
```

### Use pyenv

```sh
pyenv -h

# List installable Python versions.
pyenv install --list

# Install Python 3.6.8. Do not disable IPv6; that can cause problems later.
# See https://github.com/pyenv/pyenv/issues/430 and https://github.com/pyenv/pyenv/issues/2141
# PYTHON_CONFIGURE_OPTS="--disable-ipv6" proxychains pyenv install 3.6.8
# CC=clang PYTHON_CONFIGURE_OPTS="--disable-ipv6" proxychains pyenv install 3.6.8
# Install the build dependencies you need:
# apt install -y git openssl libssl-dev libbz2-dev libreadline-dev libsqlite3-dev libffi-dev liblzma-dev
# dnf install libsqlite3x-devel libffi-devel bzip2-devel ncurses-devel readline-devel
CC=clang pyenv install 3.6.8

# List installed versions.
pyenv versions
* system (set by /root/.pyenv/version)
  3.6.8

# Switch Python versions.
pyenv shell 3.6.8

# Create and list a virtual environment.
pyenv help virtualenv
pyenv virtualenv 3.6.8 python36
pyenv virtualenvs
  3.6.8/envs/python36 (created from /root/.pyenv/versions/3.6.8)
  python36 (created from /root/.pyenv/versions/3.6.8)

# pip changes with the environment too.
pip --version
pip 18.1 from /root/.pyenv/versions/3.6.8/envs/python36/lib/python3.6/site-packages/pip (python 3.6)

# Install a package and inspect where it was installed.
pip install scapy
pip show scapy
Name: scapy
Version: 2.5.0
Summary: Scapy: interactive packet manipulation tool
Home-page: https://scapy.net
Author: Philippe BIONDI
Author-email: guillaume@valadon.net
License: GPL-2.0-only
Location: /root/.pyenv/versions/3.6.8/envs/python36/lib/python3.6/site-packages
Requires:
Required-by:

# Activate, deactivate, or remove the virtual environment.
pyenv activate python36
pyenv deactivate
pyenv virtualenv-delete python36
```

## Further reading

I do not keep all of these tools straight; pyenv already works well for me:

- [Python virtual environments](https://docs.python.org/3/tutorial/venv.html)
- [virtualenv](https://virtualenv.pypa.io/en/latest/)
- [Pipenv](https://pipenv.pypa.io/en/latest/)
- [Differences among venv, pyenv, virtualenv, pipenv, and related tools](https://stackoverflow.com/questions/41573587/what-is-the-difference-between-venv-pyvenv-pyenv-virtualenv-virtualenvwrappe)
- [pipx](https://pipx.pypa.io/stable/) and [a pipx guide](https://sspai.com/post/82002)
- [Opening a pyenv environment in VS Code](https://stackoverflow.com/questions/72954047/how-to-open-a-virtual-environment-created-with-pyenv-with-VSCode-editor)
