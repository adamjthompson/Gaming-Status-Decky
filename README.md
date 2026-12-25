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

## What it detects

| Platform | How |
|---|---|
| **Non-Steam shortcuts** | Anything you've added to Steam as a non-Steam game: emulators set up by EmuDeck or Steam ROM Manager, or other launchers. Reported under the shortcut's name, with the launcher `Non-Steam`. With **RetroArch** switched on, a RetroArch game reports its own title instead. *On by default.* |
| **Steam** *(off by default)* | The running game's AppId, matched to your installed games. Off by default, as in the Agent, because Home Assistant's own Steam integration would be a second, competing source. Switch it on if you don't use that. |
| **Epic, GOG, Amazon Games** via [Heroic](https://heroicgameslauncher.com) | Reported under the game's store, with that store's gamertag, even when the game is launched from a Steam shortcut. |
| **Lutris** | The game name Lutris gives the game's process. |
| **RetroArch** *(off by default)* | The loaded game, asked from RetroArch over its network commands and tidied from the file name: `Legend of Zelda, The - A Link to the Past (USA)` shows as `The Legend of Zelda - A Link to the Past`. Covers EmuDeck's RetroArch, the Flatpak, and the Steam version. Needs Network Commands switched on in RetroArch; see [RetroArch](#retroarch). |
| **PCSX2**, **RPCS3** *(off by default)* | The disc's title, read from the running emulator. Needs PINE (PCSX2) or the IPC server (RPCS3) switched on in the emulator; see the Agent's README. |
| **Custom** | Rules in the config file (see [Settings](#settings)). |

When more than one matches, the order is RetroArch, Steam, Heroic, Lutris,
PCSX2 and RPCS3, non-Steam shortcuts, then Custom. A Heroic game started from a
Steam shortcut therefore still shows as Epic or GOG, and RetroArch, or PCSX2
with PINE, shows the real game title instead of the shortcut's name. RetroArch
comes first because it only answers while a game is loaded, so the Steam
version of RetroArch shows the game rather than "RetroArch".

RetroArch, PCSX2, and RPCS3 games also carry a `Console` attribute, such as
`Super Nintendo` or `PlayStation 2`. For RetroArch it comes from the core, so
a core that runs several systems reports its main one (Genesis Plus GX shows
`Sega Genesis` for Game Gear games too).

### RetroArch

1. Open RetroArch. From Game Mode, start it from your library, or launch any
   RetroArch game and open its menu.
2. Go to **Settings → Network**, switch on **Network Commands**, and leave
   **Network Command Port** at **55355**.
3. Go to **Main Menu → Configuration File → Save Current Configuration**, then
   quit RetroArch so it starts listening next time.
4. In the plugin, switch on **RetroArch** under **Platforms** and select
   **Save Settings**.

Each copy of RetroArch has its own settings, so do this in the one you launch
games with: EmuDeck uses the Flatpak, and the Steam version is separate. If
you change the port, set `RETROARCH_CMD_PORT` in `gsa_config.json` to match.
**Run Diagnostics** shows RetroArch's answer.

## Install

Decky Loader must already be installed. This plugin isn't in the Decky plugin
store. It's installed only from this repository's Releases.

1. Download `gaming-status-<version>.zip` from the [Releases page](../../releases/latest).
2. In Decky, open **Settings → General** and switch on **Developer mode**.
3. Open **Settings → Developer → Install Plugin from ZIP File** and pick the zip.
   **Install Plugin from URL** also works, with the zip's download link.

## Set up

Open the Quick Access Menu, then **Gaming Status**:

1. Under **Connection**, enter your MQTT broker's address and login, or pair
   with a Gaming Status Server (see below). The **Device name** starts as
   `Steam Deck` and becomes the Home Assistant sensor (`sensor.gsa_steam_deck`).
   For MQTT, switch on **TLS** if your broker uses it (usually port 8883).
   **CA certificate** then appears: the path on the Deck to your broker's CA
   certificate. Leave it blank to use the system's certificates.
   **Poll interval (seconds)** is how often the plugin checks what's running.
   The default is 5.
2. Under **Platforms**, switch on the ones you use.
3. Optionally, add **Gamertags**.
4. Select **Save Settings**. The status at the top shows whether it connected.

**Run Diagnostics** shows what the plugin sees right now and why. Start there
when something looks wrong. **Force Offline** publishes Offline straight away.

If the Deck goes to sleep, the broker (or the Gaming Status Server) publishes
Offline for it about a minute and a half later. Disabling or uninstalling the
plugin publishes Offline immediately.

### Connecting from anywhere

To report while the Deck is away from home, connect through a
[Gaming Status Server](https://github.com/adamjthompson/Gaming-Status-Server)
instead of your MQTT broker. You don't need the broker's address or password.

1. Ask the server's owner for an invite.
2. Under **Connection**, switch on **Use a Gaming Status Server**.
3. Paste the invite link into **Invite link** and select **Pair**. On the
   on-screen keyboard it can be easier to type the server's address there and
   the code (such as `ABCD-1234`) under **Code**.

The plugin connects straight away. If the server's owner approves new
devices, the plugin shows "Paired. The server's owner must approve this device
before it can report." Until the owner approves the Deck, the plugin tries
again every 60 seconds.

The plugin uses your MQTT broker or the server, never both, and keeps your MQTT
settings for switching back. Switching keeps the same device name, so the
sensor and its history carry over. While paired, the device name can't change.

To go back to your MQTT broker, switch off **Use a Gaming Status Server** and
select **Save Settings**. The pairing is kept, so you can switch back to the
server later without a new invite. **Forget Pairing** removes the pairing and
goes back to MQTT. You'll need a new invite to use the server again.

Once paired, the invite field is labeled **New invite link**. To pair again,
for example with a different server, paste a new invite there and select
**Pair**. The new pairing replaces the old one.

**Address at home (optional)** is the server's address on your home network.
The plugin tries it first, so reporting keeps working at home when the internet
is down. Enter it and select **Save Settings**. An address without `http://` or
`https://` is treated as `http://`. With an `http://` address, the Deck's
pairing key crosses your home network unencrypted.

If the panel shows **Can't use a server** with "the websockets package isn't
installed" (or "websockets … is too old"), the plugin's files are incomplete.
Download the zip from the [Releases page](../../releases/latest) and install
it again. Your settings are kept.

## Settings

Settings are kept in `gsa_config.json` in Decky's settings folder for the
plugin, usually `~/homebrew/settings/gaming-status/` (the **Config** line of
**Run Diagnostics** shows the exact path), in the same format as the Agent's. Only your user can read the file. The MQTT
password and the Gaming Status Server pairing key are kept there, because Game
Mode has no desktop keyring. The panel
never shows the password or the key. To keep the saved MQTT password, leave
**Password** blank. To delete it, select **Remove Saved Password**. If you
change the broker address and leave **Password** blank, the saved password is
removed rather than sent to the new broker, so enter the password again.

Custom-game rules aren't in the panel yet. To add some, edit `CUSTOM_GAMES` in
that file as described in the Agent's README, switch on **Custom**, and
select **Save Settings** (or restart the plugin).

The log is `gsa_debug.log` in the matching logs folder, usually
`~/homebrew/logs/gaming-status/`.

### Remote diagnostics

With **Allow remote diagnostics** on (the default), Gaming Status Server 0.8.0
or later can ask for the same report as **Run Diagnostics**, from its web UI.
The report shows the plugin's settings without the MQTT password or the
Server pairing key, the launchers and games it found, and running launcher
processes. It's sent to your broker, or the Server you paired with, and isn't
kept there. To stop it being sent, deselect **Allow remote diagnostics** under
**Updates & Diagnostics**, then select **Save Settings**.

## Don't run two copies on one Deck

If you also installed the desktop Agent on this Deck (its tray icon or its
systemd service), remove it or give it a different device name. Two copies with
the same device name share one sensor, and the idle one keeps overwriting the
other.

To count the Deck and your PC as one player, add both Agent sensors (for
example `sensor.gsa_steam_deck` and `sensor.gsa_gaming_pc`) to that player under
**Gaming Status Agent Sensors** in Gaming Status. Playtime, history, and
achievements from both then go to the same place.

## Updates

Decky Loader doesn't update plugins installed from a zip. To update, download
the new zip from the [Releases page](../../releases/latest) and install it the
same way. Your settings are kept.

From 0.3.4, the plugin checks GitHub once a day for a newer release. It
downloads only that release's small `versions.json`, and sends nothing but the
plugin's version. When there's a new version:

- a notification shows on the Steam Deck, once for each version
- the panel says **Update x.y.z available**
- Home Assistant shows it in **Settings → Updates**, with a link to the release
  and no Install button. Through a Gaming Status Server, that needs Server 0.8.0
  or later.

To turn the check off, deselect **Check for updates daily** under **Updates &
Diagnostics**, then select **Save Settings**. That also removes the update
entity from Home Assistant. Updating from 0.3.3 or earlier switches the check
on once.

## Development

Requirements: Node.js 18+, Python 3 with pip, and `zip`. pnpm 9 is fetched by
`npx` as needed.

```
scripts/sync_agent.sh <agent tag>   # vendor gsa_linux.py, gsa_server.py, paho-mqtt, psutil, websockets
scripts/package.sh                  # build and zip into out/
```

`py_modules/` is committed so the release zip carries paho-mqtt, psutil, and
websockets, since Decky doesn't install Python dependencies.
`py_modules/AGENT_VERSION` records which Agent release the detection came from.
The packages' exact versions and hashes are in `scripts/requirements-vendor.txt`:
the sync refuses any other download, and leaves `py_modules/` unchanged if it fails.
To try changes to an unreleased Agent, use
`scripts/sync_agent.sh --local <path to Gaming Status Agent checkout>`.

| File | What it is |
|---|---|
| `main.py` | Decky backend: runs `gsa_linux` with Decky's folders, and exposes settings, status, and diagnostics to the panel |
| `src/index.tsx` | Quick Access Menu panel, and the listener that tells the backend which non-Steam shortcut is running |
| `py_modules/` | Vendored Agent detection and its dependencies |

## Security

To report a security problem, see [SECURITY.md](SECURITY.md). Please don't open
a public issue for it.

## License

BSD 3-Clause; see [LICENSE](LICENSE). Based on the
[Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template).
