---
title: "Using KeePassXC as a Password Manager"
date: "2024-09-07 10:45:34"
tags:
  - software
---
# Introduction

I started using KeePass to manage passwords three years ago; see my earlier [KeePassXC autofill notes](https://blog.csdn.net/sinat_38816924/article/details/119886873). At the time I did not know how to use the browser extension, so I also stored passwords in the browser. That was not ideal. I recently tried the KeePassXC browser extension again, and it works well, so here are a few notes.

# Install

On desktop I use KeePassXC, which supports all major platforms: [download KeePassXC](https://keepassxc.org/download/#windows). Install the browser extension from the same page. On Android, I have long used KeePass2Android.

# KeePassXC tips

You can sync the password database using Nutstore WebDAV. That is common, so here are a couple of less obvious features.

## Use KeePassXC as a GitHub 2FA authenticator

The idea is simple: GitHub gives you a secret associated with the application and account. KeePassXC uses it to generate a TOTP (time-based one-time password), which usually expires after 30 seconds. You can then use the TOTP when signing in.

References: the [KeePassXC TOTP guide](https://keepassxc.org/docs/KeePassXC_UserGuide#_adding_totp_to_an_entry), [a Chinese setup guide](https://forum.suse.org.cn/t/topic/15776), and [this Stack Overflow discussion](https://stackoverflow.com/questions/68824508/is-there-a-free-way-to-set-up-github-2fa-without-a-mobile-device).

In GitHub's two-factor authentication settings, choose setup and copy the secret:

![](../../../assets/2024-09-07-1.png)

![](../../../assets/2024-09-07-2.png)

Open the GitHub entry in KeePassXC, right-click it, and choose **TOTP → Set up TOTP...**. Paste the secret, change any optional settings, and save the entry:

![](../../../assets/2024-09-07-3.png)

After setup, a clock icon appears on the entry. The preview pane shows the current code, and the TOTP menu opens it in a separate window. The secret can also be shown as a QR code for export to a mobile device. The browser extension can fill the TOTP into a login form.

![](../../../assets/2024-09-07-4.png)

After that, the browser can autofill the username, password, and TOTP when signing in to GitHub.

## Configure KeePassXC as an SSH agent

An `ssh-agent` stores private keys used for public-key authentication; see [this ssh-agent guide](https://www.cnblogs.com/f-ck-need-u/p/10484531.html). On Linux, I used to avoid retyping a key's passphrase with:

```sh
# https://stackoverflow.com/questions/17846529/could-not-open-a-connection-to-your-authentication-agent
eval `ssh-agent -s`
ssh-add ~/.ssh/id_rsa
```

KeePassXC can automate this: load keys when the database opens, remove them when it locks, and store the private key inside KeePassXC rather than in the home directory.

### Enable the Windows SSH agent service

Open Task Manager, find the `ssh-agent` service, start it, and set it to start automatically:

![](../../../assets/2024-09-07-5.png)

![](../../../assets/2024-09-07-6.png)

### Configure SSH agent integration in KeePassXC

See the [KeePassXC SSH agent guide](https://keepassxc.org/docs/KeePassXC_UserGuide#_ssh_agent_integration), [this setup overview](https://cloud.theodo.com/en/blog/ssh-keys-keepassxc), and [this Super User answer](https://superuser.com/questions/1595123/how-do-i-use-KeePassXC-as-an-SSH-agent).

First enable SSH agent support in settings:

![](../../../assets/2024-09-07-7.png)

Add the key file as an attachment:

![](../../../assets/2024-09-07-8.png)

Create or edit an entry. Put the key file's passphrase in the password field, attach the key in the Advanced tab, then choose the attachment in the SSH Agent tab. Save the entry. Depending on the selected options, KeePassXC loads the key and makes it available to SSH:

![](../../../assets/2024-09-07-9.png)

If you do not enable automatic loading when the database unlocks, use the entry's context menu to load the key manually:

![](../../../assets/2024-09-07-10.png)

Verify that the key was added with `ssh-add -l`.

# Further reading

- [KeePassXC User Guide](https://keepassxc.org/docs/KeePassXC_UserGuide)
