# Launch Presets

A [Millennium](https://docs.steambrew.app/) plugin that keeps several launch option presets per game.

**Picker shown when you press Play**

![Preset picker shown on launch, with Play and Cancel buttons](docs/launch.png)

**Presets in the game's Properties**

![Presets list below Launch Options, with buttons to set as default, edit and delete](docs/options.png)

## Installation

Requires [Millennium](https://steambrew.app/) (tested with 3.10, on Linux only).

1. Download `dev.jackskelt.launch-presets.star` from the [latest release](../../releases/latest).
2. Put it in Millennium's plugins folder:
   - Linux: `~/.local/share/millennium/plugins`
   - Windows: `<Steam folder>\millennium\plugins`
3. Restart Steam.
4. Enable **Launch Presets** in Steam → Millennium → Settings → Plugins, then restart Steam again.

## Usage

1. Game Properties → presets are below **Launch Options**.
2. **New preset** or **Save current options as preset**.
3. Drag presets to reorder them.
4. **Set as default** writes the preset to the game's launch options. The default is always the
   preset matching those options.
5. With **Ask which preset to use on launch** on, a picker shows up when you press Play. The choice applies to that run only (then the previous options are restored), unless you tick "Always use this one". Without a default preset, the picker also offers **Default**, which is the game's current options.

## Development
```
bun install
bun run check   # type check
bun run test    # launch flow, plus the patches against the installed Steam client
bun run build   # packs and installs
```

**Fully restart Steam after building.** In Millennium 3.10 a plugin restarted through the dev socket (which `build` and `dev` do) has its backend exit right away, and the UI is not reloaded.

Translations live in `locales/`, one file per Steam language code, and go through Millennium's localization; `frontend/i18n.ts` registers them.

If a Steam update makes the panel disappear, the patterns in `backend/main.lua` no longer match the client's JavaScript.