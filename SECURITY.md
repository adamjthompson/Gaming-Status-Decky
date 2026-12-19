# Security policy

## Reporting a problem

Please report security problems privately, through GitHub: open the
[Security tab](https://github.com/adamjthompson/Gaming-Status-Decky/security)
and choose **Report a vulnerability**. Don't open a public issue, pull request,
or discussion for it.

Include what you found, how to reproduce it, and which version you used.
Reports are handled on a best-effort basis. Once a fix is released, the
advisory is published, with credit to you unless you'd rather not.

A problem in the game detection or the server connection itself may belong
to [Gaming Status Agent](https://github.com/adamjthompson/Gaming-Status-Agent/security),
which the plugin includes. Reporting it here is fine too.

## Supported versions

Only the latest release gets fixes. Update before reporting, if you can.

## What's in scope

- How the plugin stores the MQTT password and the Gaming Status Server key.
- The plugin's backend and the calls the panel makes to it.
- The plugin's connections to your MQTT broker and to a Gaming Status Server,
  including pairing with an invite.
- The Python packages bundled in the release zip.

Not in scope: problems in Decky Loader, SteamOS, Home Assistant, or your MQTT
broker themselves.
