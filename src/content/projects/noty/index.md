---
builtWith: Rust, GPUI
date: Apr 11 2025
description: A minimal, keyboard-driven note taking app
images:
  - https://raw.githubusercontent.com/dagimg-dot/Noty/main/data/screenshots/editor.png
  - https://raw.githubusercontent.com/dagimg-dot/Noty/main/data/screenshots/search.png
repoURL: https://github.com/dagimg-dot/Noty
title: Noty
---

Noty is a minimal, keyboard-driven note taking app. Type to find a note, press Enter to open it, or to create it when nothing matches. Notes are plain Markdown files in a folder you choose, saved as you type.

It started as a GTK4 and Python app for GNOME and has since been rewritten in Rust with [GPUI](https://www.gpui.rs), so it now runs on Linux, macOS and Windows.

### Why Noty ?

I was looking for a simple note application that I can use to take notes quickly and easily. I was tired of the existing quick note applications because of the difficulty in just using them.

Many of them need you to save the notes, or ask you to save it when closing the application. I wanted something that is simple and easy to use like no hassle in saving, opening and closing note using the keyboard, create a note on the fly write what you want and it will be saved automatically.

### Key Features

- Search-first: one box to find, open or create a note
- Fully keyboard driven, with line moving and duplicating, rename, delete and text size shortcuts
- Plain Markdown files in any folder, saved automatically and reloaded when changed on disk
- Themes including Adwaita, Catppuccin, Nord, Tokyo Night and Vesper, plus custom themes in the Vicinae TOML format
- Cross-platform: Linux, macOS and Windows
