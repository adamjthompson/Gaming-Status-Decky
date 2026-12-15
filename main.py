"""Gaming Status for Decky Loader.

Runs Gaming Status Agent's Linux detection (py_modules/gsa_linux.py, copied
from the Gaming Status Agent repo by scripts/sync_agent.sh) inside Decky's
backend, with the Quick Access Menu panel in place of the tray. The frontend
adds one source the agent can't see on its own: the non-Steam shortcut Steam
says is running.
"""
import asyncio
import os
import threading

# decky is provided by Decky Loader at runtime; gsa_linux is in py_modules/.
import decky
import gsa_linux as gsa

# Launcher label for non-Steam shortcuts. Gaming Status shows any label it
# doesn't have an icon for with the generic Agent icon, and doesn't treat this
# one as Steam, so a shortcut never defers to the native Steam sensor.
SHORTCUT_LABEL = "Non-Steam"
# Plugin-only switch, kept in the same config file. load_config() keeps keys
# it doesn't know, and the desktop agent ignores this one.
SHORTCUT_ENABLE_KEY = "ENABLE_NONSTEAM"
# Device name on a fresh install. The agent's own default comes from the
# account name, which is always "deck" here, so it would fall back to "Gamer".
DEFAULT_DEVICE_NAME = "Steam Deck"

# Settings the panel may change. Anything else in a patch is ignored.
EDITABLE_KEYS = {
    "HA_DEVICE_NAME": str, "MQTT_BROKER": str, "MQTT_PORT": int, "MQTT_USER": str,
    "MQTT_PASS": str, "MQTT_TLS": bool, "MQTT_CA_CERT": str, "POLL_INTERVAL": int,
    "EPIC_PROFILE_NAME": str, "GOG_PROFILE_NAME": str, "STEAM_PROFILE_NAME": str,
    SHORTCUT_ENABLE_KEY: bool,
    **{key: bool for key in gsa.PLATFORM_ENABLE_KEYS.values()},
}


def _configure_paths():
    """Keep the agent's files in Decky's folders, not ~/.config."""
    settings = decky.DECKY_PLUGIN_SETTINGS_DIR
    gsa.CONFIG_DIR = settings
    gsa.CONFIG_FILE = os.path.join(settings, "gsa_config.json")
    gsa.UPDATE_STATE_FILE = os.path.join(settings, "gsa_update.json")
    gsa.DEBUG_LOG_FILE = os.path.join(decky.DECKY_PLUGIN_LOG_DIR, "gsa_debug.log")
    gsa.HEADLESS = True
    # PCSX2 and RPCS3 put their control sockets in $XDG_RUNTIME_DIR, which
    # Decky's backend may be started without.
    if not os.environ.get("XDG_RUNTIME_DIR"):
        runtime = f"/run/user/{os.getuid()}"
        if os.path.isdir(runtime):
            os.environ["XDG_RUNTIME_DIR"] = runtime


def _prepare_config():
    """Write plugin defaults on first run; keep the update check off for good.

    Decky's store updates the plugin, and the agent's GitHub check would
    compare the agent's version, not the plugin's.
    """
    config = gsa.load_config()
    changed = False
    if not os.path.exists(gsa.CONFIG_FILE):
        config["HA_DEVICE_NAME"] = DEFAULT_DEVICE_NAME
        config[SHORTCUT_ENABLE_KEY] = True
        changed = True
    if config.get("CHECK_FOR_UPDATES"):
        config["CHECK_FOR_UPDATES"] = False
        changed = True
    if changed:
        gsa.save_config(config)


def _coerce(kind, value):
    if kind is bool:
        return bool(value)
    if kind is int:
        return int(value)
    return "" if value is None else str(value).strip()


def _broker_changed(old, new):
    """True when the broker's address differs (case-blind). A port change on
    the same machine, such as moving to 8883 for TLS, doesn't count."""
    def where(config):
        return str(config.get("MQTT_BROKER") or "").strip().lower()
    return where(old) != where(new)


class Plugin:
    def __init__(self):
        self._shortcut_lock = threading.Lock()
        self._shortcut = None

    # --- source for gsa.resolve_sources() ---
    def _shortcut_title(self):
        if not gsa.CONFIG.get(SHORTCUT_ENABLE_KEY, True):
            return None
        with self._shortcut_lock:
            return self._shortcut[1] if self._shortcut else None

    # --- lifecycle ---
    async def _main(self):
        _configure_paths()
        gsa._init_logging()
        gsa.debug_log(f"=== GAMING STATUS (DECKY) {decky.DECKY_PLUGIN_VERSION}, "
                      f"agent {gsa.GSA_VERSION} ===")
        _prepare_config()
        if not any(label == SHORTCUT_LABEL for label, _ in gsa.EXTERNAL_SOURCES):
            gsa.EXTERNAL_SOURCES.append((SHORTCUT_LABEL, self._shortcut_title))
        await asyncio.get_running_loop().run_in_executor(None, gsa.start_services)
        decky.logger.info("Gaming Status started")

    async def _unload(self):
        # Publishes Offline before disconnecting.
        await asyncio.get_running_loop().run_in_executor(None, gsa.stop_services)
        decky.logger.info("Gaming Status stopped")

    async def _uninstall(self):
        pass

    # --- called from the frontend ---
    async def get_config(self):
        config = {key: gsa.CONFIG.get(key, gsa.DEFAULT_CONFIG.get(key))
                  for key in EDITABLE_KEYS if key != "MQTT_PASS"}
        config[SHORTCUT_ENABLE_KEY] = bool(gsa.CONFIG.get(SHORTCUT_ENABLE_KEY, True))
        config["MQTT_PASS_SET"] = bool(gsa.CONFIG.get("MQTT_PASS")
                                       or gsa.CONFIG.get(gsa.KEYRING_PENDING))
        config["PLATFORMS"] = [
            {"name": name, "key": gsa.PLATFORM_ENABLE_KEYS[name],
             "note": gsa.PLATFORM_NOTES.get(name, "")}
            for name in gsa.PLATFORM_ORDER
        ]
        return config

    async def save_config(self, patch):
        """Apply the panel's changes and restart detection and MQTT.

        A blank password keeps the saved one; the panel never receives it.
        Except when the broker's address changes: the saved password
        belongs to the old broker and is not sent to a new one unasked, so it
        is removed and has to be entered again.
        """
        if not isinstance(patch, dict):
            return {"ok": False, "error": "Invalid settings"}
        updated = dict(gsa.CONFIG)
        try:
            for key, value in patch.items():
                kind = EDITABLE_KEYS.get(key)
                if kind is None:
                    continue
                if key == "MQTT_PASS" and not value:
                    continue
                updated[key] = _coerce(kind, value)
        except (TypeError, ValueError) as e:
            return {"ok": False, "error": f"Invalid value: {e}"}
        password_cleared = False
        if not patch.get("MQTT_PASS") and _broker_changed(gsa.CONFIG, updated):
            password_cleared = bool(updated.get("MQTT_PASS") or updated.get(gsa.KEYRING_PENDING))
            updated["MQTT_PASS"] = ""
            updated.pop(gsa.KEYRING_PENDING, None)
        updated["CHECK_FOR_UPDATES"] = False
        if not gsa.save_config(updated):
            return {"ok": False, "error": "Could not write the config file; see the log."}
        gsa.restart_services()
        return {"ok": True, "password_cleared": password_cleared}

    async def clear_password(self):
        updated = dict(gsa.CONFIG, MQTT_PASS="")
        updated.pop(gsa.KEYRING_PENDING, None)
        if not gsa.save_config(updated):
            return {"ok": False, "error": "Could not write the config file; see the log."}
        gsa.restart_services()
        return {"ok": True}

    async def get_state(self):
        with gsa.STATE_LOCK:
            state = dict(gsa.GLOBAL_STATE)
        client = gsa.client
        state["mqtt_connected"] = bool(client and client.is_connected())
        state["mqtt_error"] = gsa.MQTT_SETUP_ERROR
        state["broker"] = gsa.CONFIG.get("MQTT_BROKER", "")
        state["sensor"] = f"sensor.gsa_{gsa.PROFILE_SANITIZED}"
        return state

    async def force_offline(self):
        gsa.force_offline(None, None)
        return True

    async def run_diagnostics(self):
        loop = asyncio.get_running_loop()
        try:
            report = await loop.run_in_executor(None, gsa.build_diagnostic_report)
        except Exception as e:  # noqa: BLE001 - shown to the user, not raised
            return f"Diagnostics failed: {e}"
        with self._shortcut_lock:
            shortcut = self._shortcut
        line = (f"Non-Steam shortcut running: {shortcut[1]} (AppId {shortcut[0]})"
                if shortcut else "Non-Steam shortcut running: none")
        return f"{report}\n{line}"

    async def set_running_shortcut(self, appid, name):
        """Called by the frontend when a non-Steam shortcut starts or stops."""
        title = str(name).strip()[:gsa.MAX_TITLE_LEN] if name else ""
        with self._shortcut_lock:
            previous = self._shortcut
            self._shortcut = (int(appid or 0), title) if title else None
        if previous != self._shortcut:
            gsa.debug_log(f"Non-Steam shortcut: {title} ({appid})" if title
                          else "Non-Steam shortcut: none running")
        return True
