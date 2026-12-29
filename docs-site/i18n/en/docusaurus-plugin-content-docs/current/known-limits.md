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

## Management screens

The app has no screens to edit an existing sandbox’s environment variables, manage security groups or register storage locations.
Use the service API for these tasks.
Firecrab 0.6.0 retired the dashboard on port 5523.
Manage sandboxes in the [app window, terminal or browser](./screens.mdx).

## Linux apps

- On a Linux computer, sign in to an X11 or Wayland desktop.
- Apps that need X11 inside the sandbox cannot open.
- Input method support varies by app. Apps that support Wayland’s `text-input-v3` can compose text such as Korean. See [Input and window limits](./linux-apps.mdx#limits).

## AI agents

- The Antigravity, Cursor and Kimi agents cannot run on Alpine.
- Some agents read files or run commands without asking. A dot marks these actions under [Permissions](./ai.mdx#permissions).

## Folders and terminals

- This computer and a sandbox cannot share folders yet.
- You can open up to eight [terminals in the app](./screens.mdx#terminal-tabs) per sandbox. Use a separate terminal app for a sandbox on another computer.
- `firecrab shell` works on macOS only. It creates Ubuntu sandboxes only.
- systemd does not run in a sandbox that `firecrab shell` creates. `systemctl` does not work there.

## Apple's check

macOS blocks the first start of a build that Apple has not checked.
How to open it is in [Get started](./start.mdx#unsigned).
