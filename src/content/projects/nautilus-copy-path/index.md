---
builtWith: Python, Nautilus Python, GTK4
date: Oct 08 2026
description:
  A Nautilus (GNOME Files) extension adding customizable "Copy Path" and "Copy
  as..." context menus.
images:
  - https://raw.githubusercontent.com/dagimg-dot/nautilus-copy-path/main/assets/screenshot.svg
repoURL: https://github.com/dagimg-dot/nautilus-copy-path
title: Nautilus Copy Path
---

A Nautilus extension that adds a "Copy Path" item and a "Copy as..." submenu to the right-click menu for files, folders and the empty space of a folder.

### Features

- One click copies the default path format
- Copy as absolute path, `~` path, Git-relative path, shell-quoted path, name only, file URI or Markdown link
- Multi-file selection as newline-separated, shell-quoted or JSON array
- Works on Wayland and X11 through the GTK4 clipboard, with `wl-copy` and `xclip` as a fallback
- Optional desktop notification on copy and a JSON config file
