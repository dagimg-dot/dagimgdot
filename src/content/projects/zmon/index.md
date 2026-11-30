---
builtWith: Zig, nanoui
date: Nov 17 2026
description:
  A system monitor for Linux that groups every process by the app it belongs
  to, drawn natively in Zig.
images:
  - https://raw.githubusercontent.com/dagimg-dot/zmon/main/docs/screenshots/processes.png
  - https://raw.githubusercontent.com/dagimg-dot/zmon/main/docs/screenshots/cpu.png
repoURL: https://github.com/dagimg-dot/zmon
title: zmon
---

zmon is a system monitor for Linux that shows the apps you opened, with their launcher icons and the helper processes they started folded in. Live CPU, memory, disk and network, drawn natively in Zig with nanoui. No webview, no root and no helper process.

### Features

- Apps view: each app with its icon and child processes, sortable by CPU, memory, disk or threads
- Processes view: search by name or PID, or type `:8080` to find what holds a port
- Details: command line, parent chain, the systemd unit or container that keeps a process alive, the Git repository it works in and the sockets it holds
- Device pages for CPU, memory, disk, network and battery with live charts
- 34 built-in themes (Catppuccin, Nord, Gruvbox, Rosé Pine, Tokyo Night and more) plus custom themes
- Fully keyboard driven, with larger text, higher contrast and reduced motion settings
- Light on resources: reads `/proc` and `/sys` on its own thread, only for the page on screen
