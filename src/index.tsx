import {
  ButtonItem,
  ConfirmModal,
  Field,
  PanelSection,
  PanelSectionRow,
  Router,
  TextField,
  ToggleField,
  showModal,
  staticClasses,
} from "@decky/ui";
import { callable, definePlugin, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import { FaGamepad } from "react-icons/fa";

// --- Backend calls (main.py) ---

interface Platform {
  name: string;
  key: string;
  note: string;
}

interface Config {
  HA_DEVICE_NAME: string;
  MQTT_BROKER: string;
  MQTT_PORT: number;
  MQTT_USER: string;
  MQTT_TLS: boolean;
  MQTT_CA_CERT: string;
  POLL_INTERVAL: number;
  EPIC_PROFILE_NAME: string;
  GOG_PROFILE_NAME: string;
  STEAM_PROFILE_NAME: string;
  ENABLE_NONSTEAM: boolean;
  MQTT_PASS_SET: boolean;
  PLATFORMS: Platform[];
  [key: string]: unknown;
}

interface State {
  status: string;
  game: string;
  launcher: string;
  start_time: string;
  mqtt_connected: boolean;
  mqtt_error: string;
  broker: string;
  sensor: string;
}

interface Result {
  ok: boolean;
  error?: string;
  // The broker changed and no new password was given, so the old one was
  // removed rather than sent to the new broker.
  password_cleared?: boolean;
}

const getConfig = callable<[], Config>("get_config");
const saveConfig = callable<[patch: Record<string, unknown>], Result>("save_config");
const clearPassword = callable<[], Result>("clear_password");
const getState = callable<[], State>("get_state");
const forceOffline = callable<[], boolean>("force_offline");
const runDiagnostics = callable<[], string>("run_diagnostics");
const setRunningShortcut = callable<[appid: number, name: string | null], boolean>(
  "set_running_shortcut",
);

// --- Non-Steam shortcut tracking ---

// Non-Steam shortcuts are app type Shortcut (EAppType.Shortcut); their AppIds
// also have the high bit set, which is the fallback if the overview isn't
// loaded yet.
const APP_TYPE_SHORTCUT = 1073741824;

function shortcutName(appid: number): string | null {
  const overview = appStore.GetAppOverviewByAppID(appid);
  const isShortcut = overview
    ? overview.app_type === APP_TYPE_SHORTCUT
    : appid >= 0x80000000;
  if (!isShortcut) return null;
  return overview?.display_name?.trim() || null;
}

let runningShortcut: number | null = null;

function reportShortcut(appid: number | null, name: string | null) {
  runningShortcut = appid;
  setRunningShortcut(appid ?? 0, name).catch((e) =>
    console.error("Gaming Status: could not report shortcut", e),
  );
}

function seedRunningShortcut() {
  const app = Router.MainRunningApp;
  const name = app ? shortcutName(app.appid) : null;
  reportShortcut(name && app ? app.appid : null, name);
}

// --- Panel ---

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <PanelSection title={title}>{children}</PanelSection>;
}

function Status({ state }: { state: State | null }) {
  if (!state) {
    return (
      <PanelSectionRow>
        <Field label="Loading…" />
      </PanelSectionRow>
    );
  }
  const playing = state.status === "playing";
  const mqtt = state.mqtt_error
    ? state.mqtt_error
    : state.mqtt_connected
      ? `Connected to ${state.broker}`
      : `Not connected to ${state.broker}`;
  return (
    <>
      <PanelSectionRow>
        <Field
          label={playing ? state.game : "Not playing"}
          description={playing ? `${state.launcher} · since ${state.start_time}` : state.sensor}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <Field label="MQTT" description={mqtt} />
      </PanelSectionRow>
    </>
  );
}

function Content() {
  const [config, setConfig] = useState<Config | null>(null);
  const [state, setState] = useState<State | null>(null);
  const [password, setPassword] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getConfig().then(setConfig);
    let active = true;
    const refresh = () =>
      getState()
        .then((s) => active && setState(s))
        .catch(() => undefined);
    refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (!config) {
    return (
      <Section title="Gaming Status">
        <PanelSectionRow>
          <Field label="Loading…" />
        </PanelSectionRow>
      </Section>
    );
  }

  const set = (key: string, value: unknown) => {
    setConfig({ ...config, [key]: value });
    setDirty(true);
  };

  const text = (key: string, label: string, opts: { description?: string; numeric?: boolean } = {}) => (
    <PanelSectionRow>
      <TextField
        label={label}
        description={opts.description}
        mustBeNumeric={opts.numeric}
        value={String(config[key] ?? "")}
        onChange={(e) => set(key, opts.numeric ? Number(e.target.value) || 0 : e.target.value)}
      />
    </PanelSectionRow>
  );

  const toggle = (key: string, label: string, description?: string) => (
    <PanelSectionRow>
      <ToggleField
        label={label}
        description={description}
        checked={Boolean(config[key])}
        onChange={(checked) => set(key, checked)}
      />
    </PanelSectionRow>
  );

  const onSave = async () => {
    setSaving(true);
    const { PLATFORMS: _platforms, MQTT_PASS_SET: _passSet, ...patch } = config;
    const result = await saveConfig(password ? { ...patch, MQTT_PASS: password } : patch);
    setSaving(false);
    if (result.ok) {
      setDirty(false);
      if (password) setConfig({ ...config, MQTT_PASS_SET: true });
      else if (result.password_cleared) setConfig({ ...config, MQTT_PASS_SET: false });
      setPassword("");
      toaster.toast({
        title: "Gaming Status",
        body: result.password_cleared
          ? "Settings saved. The broker changed, so enter its password again."
          : "Settings saved. Reconnecting…",
      });
    } else {
      toaster.toast({ title: "Gaming Status", body: result.error ?? "Could not save settings." });
    }
  };

  const onClearPassword = async () => {
    const result = await clearPassword();
    if (result.ok) {
      setConfig({ ...config, MQTT_PASS_SET: false });
      toaster.toast({ title: "Gaming Status", body: "Password removed. Reconnecting…" });
    }
  };

  const onDiagnostics = async () => {
    const report = await runDiagnostics();
    showModal(
      <ConfirmModal
        strTitle="Gaming Status diagnostics"
        strDescription={
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "12px", maxHeight: "60vh", overflowY: "auto" }}>
            {report}
          </pre>
        }
        strOKButtonText="Close"
        bAlertDialog
      />,
    );
  };

  return (
    <>
      <Section title="Status">
        <Status state={state} />
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => forceOffline()}>
            Force Offline
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={onDiagnostics}>
            Run Diagnostics
          </ButtonItem>
        </PanelSectionRow>
      </Section>

      <Section title="MQTT">
        {text("MQTT_BROKER", "Broker", { description: "Address of your MQTT broker" })}
        {text("MQTT_PORT", "Port", { numeric: true })}
        {text("MQTT_USER", "Username")}
        <PanelSectionRow>
          <TextField
            label="Password"
            description={config.MQTT_PASS_SET ? "Saved. Leave blank to keep it." : "Not set"}
            bIsPassword
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setDirty(true);
            }}
          />
        </PanelSectionRow>
        {config.MQTT_PASS_SET && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={onClearPassword}>
              Remove Saved Password
            </ButtonItem>
          </PanelSectionRow>
        )}
        {toggle("MQTT_TLS", "TLS")}
        {config.MQTT_TLS && text("MQTT_CA_CERT", "CA certificate", { description: "Path on the Deck; blank uses the system's" })}
        {text("HA_DEVICE_NAME", "Device name", { description: "Becomes sensor.gsa_<device name>" })}
        {text("POLL_INTERVAL", "Poll interval (seconds)", { numeric: true })}
      </Section>

      <Section title="Platforms">
        {toggle("ENABLE_NONSTEAM", "Non-Steam shortcuts", "Games added to Steam as shortcuts, such as emulators")}
        {config.PLATFORMS.map((p) => (
          <div key={p.key}>{toggle(p.key, p.name, p.note || undefined)}</div>
        ))}
      </Section>

      <Section title="Gamertags">
        {text("STEAM_PROFILE_NAME", "Steam")}
        {text("EPIC_PROFILE_NAME", "Epic")}
        {text("GOG_PROFILE_NAME", "GOG")}
      </Section>

      <Section title="Save">
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!dirty || saving} onClick={onSave}>
            {saving ? "Saving…" : dirty ? "Save Settings" : "Saved"}
          </ButtonItem>
        </PanelSectionRow>
      </Section>
    </>
  );
}

export default definePlugin(() => {
  const lifetime = SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n) => {
    if (n.bRunning) {
      const name = shortcutName(n.unAppID);
      if (name) reportShortcut(n.unAppID, name);
    } else if (n.unAppID === runningShortcut) {
      reportShortcut(null, null);
    }
  });
  seedRunningShortcut();

  return {
    name: "Gaming Status",
    titleView: <div className={staticClasses.Title}>Gaming Status</div>,
    content: <Content />,
    icon: <FaGamepad />,
    onDismount() {
      lifetime.unregister();
      reportShortcut(null, null);
    },
  };
});
