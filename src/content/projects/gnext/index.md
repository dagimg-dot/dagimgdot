---
builtWith: Typescript, Bun
date: Nov 01 2025
description:
  An all-in-one CLI tool to create and develop GNOME Extensions with TypeScript
  support.
repoURL: https://github.com/dagimg-dot/gnext
demoURL: https://www.npmjs.com/package/@dagimg-dot/gnext
title: GN'EXT
---

After building a few GNOME Shell extensions ([Veil](https://extensions.gnome.org/extension/8786/veil) and the [Vicinae extension](https://extensions.gnome.org/extension/8594/vicinae)), I kept repeating the same setup: TypeScript build, schemas, translations, a nested shell for testing and packaging for the store. GN'EXT bundles all of it into one CLI.

### Features

- Scaffold a new extension from a template with `bun create @dagimg-dot/gnext`
- Build with TypeScript, translations, resources and schemas
- Develop in a nested GNOME Shell with hot reload
- Watch extension logs in real time
- Package and publish to extensions.gnome.org
