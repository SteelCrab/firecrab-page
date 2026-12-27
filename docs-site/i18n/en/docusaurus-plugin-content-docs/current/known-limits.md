---
title: Known limits
sidebar_position: 9
sidebar_label: Known limits
description: What does not work yet
---

# Known limits

## Computers

- macOS needs Apple silicon, macOS 15 or later and support for nested virtualization. Apple documents nested virtualization for M3 and later.
- Linux needs x86_64 or arm64 and `/dev/kvm`.
- Windows needs x64, WSL2 and hardware virtualization.
- The app checks your computer when it starts for the first time.

## Preview

- The apps for Linux (`.deb`, `.rpm`) and Windows are still a preview.
- The app for macOS is not a preview.
- The `firecrab` command and the service on Linux are not a preview.
- The Windows app and the Linux window have not been tested on physical computers in this release.
- Some Linux desktops need an extension to show a tray. When no icon appears, use the same actions in the window.

## Not there yet

- There are no folders that this computer and a sandbox share yet.
- Linux programs that need X11 cannot open.
- You cannot type with an input method (Korean, Japanese, Chinese and others) into the window of a Linux app.
- `firecrab shell` works on macOS only. It creates Ubuntu sandboxes only.
- systemd does not run in a sandbox that `firecrab shell` creates. `systemctl` does not work there.

## Apple's check

macOS blocks the first start of a build that Apple has not checked.
How to open it is in [Get started](./start.mdx#unsigned).
