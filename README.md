# OpenFrenchifyProxy

Local Minecraft 1.8.9 proxy for Hypixel: stats overlay (Bed Wars, SkyWars, Duels), blacklist alerts, ping, nick detection, party tracking and more.
For support : https://discord.gg/BZ8B5QvyjY

> **Discontinued project.** This repository is an archive: no support or updates are planned. Using a proxy on Hypixel is at your own risk.

## Layout

The Windows, macOS and Linux versions share exactly the same code, so there is a single branch with one build command per platform.

```
src/                 application code
  index.js           entry point: local server, commands, overlay
  checks.js          detections (autoblock, noslow, scaffold...)
  api/               Hypixel, Mojang, Seraph, Winstreak, Aurora
  overlay/ proxy/ utils/
config/              known-nicks.json and your saved configs
config.example.json  config template, without API keys
scripts/             setup, check and build
```

## Run from source

Requires [Node.js](https://nodejs.org) 18 or later.

```sh
npm ci
npm run setup    # creates config.json
npm start
```

Fill in your keys in `config.json` (`hypixelApiKey`, `seraphApiKey`, `winstreakKey`, `auroraApiKey`), then connect Minecraft 1.8.9 to `127.0.0.1:25566`. In game, `.f help` lists the commands. Keys can also be set with `.f hkey`, `.f skey`, `.f wskey` and `.f ndkey`.

`config.json` is ignored by git: never publish your keys.

## Build

```sh
npm run build            # all three platforms
npm run build:windows    # dist/windows/Frenchify4.0.exe
npm run build:macos      # dist/macos/Frenchify4.0-macos
npm run build:linux      # dist/linux/Frenchify4.0-linux
```

Each folder in `dist/` contains the executable and the files it reads at startup. Run it from that folder. Expect about 400 MB per platform.

- **Linux / macOS**: run `chmod +x Frenchify4.0-*` before the first launch.
- **macOS**: the executable is x64 and unsigned. You need to allow it in the security settings, and Apple Silicon requires Rosetta.

## Where the code comes from

The sources were reconstructed from the 4.0 executables. When recompiled with Node 18.5.0, their 254 functions produced the same V8 bytecode as the three original executables. The only changes since then are one log message translated to English and a fix for the Seraph tag color in nametags. Comments and some variable names no longer existed in the binaries, hence generic names such as `value` or `arg`.
