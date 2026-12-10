---
title: "Managing and Using SSH Keys"
date: "2025-04-19 18:42:22"
tags:
  - software
---
# Background

I develop on Windows and use VS Code Remote SSH to work on servers. To pull and push code from a server, I used to upload a private key to it.

1. I have several servers, especially when multiple VMs are running, so uploading a private key to each one is not safe.
2. I use different keys for different groups of servers.
3. Poor filenames make it easy to forget which key belongs to which group.
4. I do not like passphrases, especially weak ones.

After experimenting, I settled on a convenient key-management setup:

1. Create a key pair and upload the public key to each server. Usually one key pair is enough: distribute the public key and keep the private key safe. If you need multiple pairs, name the files carefully.
2. Store the private key in KeePassXC and configure its SSH agent integration. Unlocking the database loads the key into `ssh-agent`; locking it removes the key. The KeePass database syncs through Nutstore, so the same key is available on different computers.
3. Configure `~/.ssh/config`. Use agent forwarding so the server can authenticate to GitHub without storing a Git private key there.

# Create the key pair and upload the public key

See [managing multiple SSH keys with Git](https://yanzhenjie.blog.csdn.net/article/details/69487932).

```sh
ssh-keygen -t rsa -b 4096 -C "id_rsa_common"

# Reuse this key for the relevant servers.
# Copy the public key to ~/.ssh/authorized_keys on each server.
# You can also upload this public key to GitHub.
```

# Store the key in KeePassXC

See [using KeePassXC as a password manager](/en/computer/software/using-keepass-password-manager/) and [syncing KeePass with Nutstore](https://help.jianguoyun.com/?p=3348).

## Enable the Windows SSH agent service

Open Task Manager, find the `ssh-agent` service, start it, and set it to start automatically:

![](../../../assets/2025-04-19-1.png)

![](../../../assets/2025-04-19-2.png)

## Configure SSH agent integration in KeePassXC

See the [KeePassXC SSH agent guide](https://keepassxc.org/docs/KeePassXC_UserGuide#_ssh_agent_integration), [this overview](https://cloud.theodo.com/en/blog/ssh-keys-keepassxc), and [this Super User guide](https://superuser.com/questions/1595123/how-do-i-use-KeePassXC-as-an-SSH-agent).

Enable SSH agent support in the KeePassXC settings:

![](../../../assets/2025-04-19-3.png)

Add the key file as an attachment:

![](../../../assets/2025-04-19-4.png)

Create or edit a KeePass entry. Put the key's passphrase in the password field, add the key file in the Advanced tab, then select the attachment in the SSH Agent tab. Save the entry. Depending on the chosen options, KeePassXC loads the key for use:

![](../../../assets/2025-04-19-5.png)

If keys are not loaded automatically when the database unlocks, make them available from the entry's context menu:

![](../../../assets/2025-04-19-6.png)

Verify that the key is loaded with `ssh-add -l`.

# Configure `~/.ssh/config`

See the [`ssh_config(5)` manual](https://man7.org/linux/man-pages/man5/ssh_config.5.html). For example:

```sshconfig
Host legion-rocky9-01
    HostName 192.168.1.11
    User root
    ForwardAgent yes

Host legion-rocky9-02
    HostName 192.168.1.4
    User root
    ForwardAgent yes
```

Now `ssh legion-rocky9-02` can log in without asking for a passphrase, using the local SSH agent.

`ForwardAgent` forwards the connection to the authentication agent to the remote host. When logged into a server, the remote host can use the agent on the local computer. That lets you run `git pull` on the server: when Git needs authentication, the request is forwarded to the local agent. The server itself never needs a copy of the Git private key.
