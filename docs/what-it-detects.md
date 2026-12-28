# What It Detects

| Platform | How |
|---|---|
| **Non-Steam shortcuts** | Anything you've added to Steam as a non-Steam game: emulators set up by EmuDeck or Steam ROM Manager, or other launchers. Reported under the shortcut's name, with the launcher `Non-Steam`. With **RetroArch** switched on, a RetroArch game reports its own title instead. *On by default.* |
| **Steam** *(off by default)* | The running game's AppId, matched to your installed games. Off by default, as in the Agent, because Home Assistant's own Steam integration would be a second, competing source. Switch it on if you don't use that. |
| **Epic, GOG, Amazon Games** via [Heroic](https://heroicgameslauncher.com) | Reported under the game's store, with that store's gamertag, even when the game is launched from a Steam shortcut. |
| **Lutris** | The game name Lutris gives the game's process. |
| **RetroArch** *(off by default)* | The loaded game, asked from RetroArch over its network commands and tidied from the file name: `Legend of Zelda, The - A Link to the Past (USA)` shows as `The Legend of Zelda - A Link to the Past`. Covers EmuDeck's RetroArch, the Flatpak, and the Steam version. Needs Network Commands switched on in RetroArch; see [RetroArch](retroarch.md). |
| **PCSX2**, **RPCS3** *(off by default)* | The disc's title, read from the running emulator. Needs PINE (PCSX2) or the IPC server (RPCS3) switched on in the emulator; see [Emulators](https://adamjthompson.github.io/Gaming-Status-Agent/using/emulators/) in the Agent's documentation. |
| **Custom** | Rules in the config file (see [Settings](settings.md)). |

When more than one matches, the order is RetroArch, Steam, Heroic, Lutris, PCSX2 and RPCS3, non-Steam shortcuts, then Custom. A Heroic game started from a Steam shortcut therefore still shows as Epic or GOG, and RetroArch, or PCSX2 with PINE, shows the real game title instead of the shortcut's name. RetroArch comes first because it only answers while a game is loaded, so the Steam version of RetroArch shows the game rather than "RetroArch".

RetroArch, PCSX2, and RPCS3 games also carry a `Console` attribute, such as `Super Nintendo` or `PlayStation 2`. For RetroArch it comes from the core, so a core that runs several systems reports its main one (Genesis Plus GX shows `Sega Genesis` for Game Gear games too).

## Choosing Platforms

Switch platforms on or off under **Platforms**, then select **Save Settings**.

![The Platforms section, with a switch for each platform](images/platforms.png){ width="330" }
