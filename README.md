![Gaming Status Logo](docs/assets/logo.png)

# Gaming Status for Decky

A [Decky Loader](https://decky.xyz) plugin that reports what you're playing on
your Steam Deck to Home Assistant over MQTT, or from anywhere through a
[Gaming Status Server](https://github.com/adamjthompson/Gaming-Status-Server),
for the [Gaming Status](https://github.com/adamjthompson/Gaming-Status) integration.

It runs the same detection as the Linux version of
[Gaming Status Agent](https://github.com/adamjthompson/Gaming-Status-Agent), in
Game Mode and Desktop Mode, and publishes the same sensor in the same format.
Home Assistant discovers it automatically, and Gaming Status treats it like any
other copy of the Agent. Settings live in the Quick Access Menu (the **...**
button) instead of a tray icon.

It detects Steam games, non-Steam shortcuts, Epic, GOG, and Amazon Games through
Heroic, Lutris, RetroArch, PCSX2, RPCS3 *(experimental)*, and 11 more emulators,
including Dolphin, DuckStation, and PPSSPP, plus your own rules.

<img src="docs/images/status.png" width="330" alt="Preview of the Status section, showing the game being played and the connection"> <img src="docs/images/platforms.png" width="330" alt="Preview of the Platforms section, with a switch for each platform">

*Previews made from the plugin's panel, with made-up settings.*

## Documentation

Setup, platforms, RetroArch, settings, diagnostics, updates, and development are
covered at
**[adamjthompson.github.io/Gaming-Status-Decky](https://adamjthompson.github.io/Gaming-Status-Decky/)**.

## Install

Decky Loader must already be installed. This plugin isn't in the Decky plugin
store. It's installed only from this repository's Releases.

1. Download `gaming-status-<version>.zip` from the [Releases page](https://github.com/adamjthompson/Gaming-Status-Decky/releases/latest).
2. In Decky, open **Settings → General** and switch on **Developer mode**.
3. Open **Settings → Developer → Install Plugin from ZIP File** and pick the zip.
   **Install Plugin from URL** also works, with the zip's download link.

Then [set it up](https://adamjthompson.github.io/Gaming-Status-Decky/set-up/).

## Security

To report a security problem, see [SECURITY.md](SECURITY.md). Please don't open
a public issue for it.

## License

BSD 3-Clause; see [LICENSE](LICENSE). Based on the
[Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template).
