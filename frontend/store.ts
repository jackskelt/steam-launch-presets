// Presets per app and global settings, persisted in the plugin config. The in-memory
// cache is the source of truth: the launch handler reads it synchronously and the UI
// subscribes to it.
import { pluginConfig } from 'millennium';
import { useSyncExternalStore } from 'react';

export interface Preset {
	id: string;
	name: string;
	options: string;
}

export interface AppPresets {
	presets: Preset[];
	/** show the picker when the game is launched */
	ask: boolean;
}

export interface Settings {
	/** show the picker at all; games can still opt out one by one */
	picker: boolean;
	/** show the commands in the picker */
	preview: boolean;
	/** bring the Steam window to the front for the picker */
	focus: boolean;
}

const SETTINGS_KEY = 'settings';
const key = (appid: number) => `app_${appid}`;
const listeners = new Set<() => void>();
let cache: Record<string, unknown> = {};
let loaded = false;
let revision = 0;

const notify = () => {
	revision++;
	listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

/** resolves once the stored config has been read (awaited by the tests) */
export const ready: Promise<void> = pluginConfig
	.getAll()
	.then((all) => {
		cache = { ...all };
		loaded = true;
		notify();
	})
	.catch((e) => console.error('failed to read the config', e));

export function getPresets(appid: number): AppPresets {
	const data = cache[key(appid)] as Partial<AppPresets> | undefined;
	return {
		// an empty Lua table may come back as an object instead of an array
		presets: Array.isArray(data?.presets) ? data.presets : [],
		ask: data?.ask ?? true,
	};
}

function write(name: string, value: object): void {
	cache[name] = value;
	notify();
	// the SDK types say the value is a string, but the runtime accepts any JSON
	pluginConfig.set(name, value as any).catch((e) => console.error('failed to save', name, e));
}

export const updatePresets = (appid: number, change: Partial<AppPresets>) =>
	write(key(appid), { ...getPresets(appid), ...change });

export const getSettings = (): Settings => ({
	picker: true,
	preview: true,
	focus: true,
	...(cache[SETTINGS_KEY] as Partial<Settings> | undefined),
});

export const updateSettings = (change: Partial<Settings>) => write(SETTINGS_KEY, { ...getSettings(), ...change });

/** Adds the preset, or replaces the one with the same id. */
export function savePreset(appid: number, preset: Preset): void {
	const { presets } = getPresets(appid);
	const exists = presets.some((p) => p.id === preset.id);
	updatePresets(appid, {
		presets: exists ? presets.map((p) => (p.id === preset.id ? preset : p)) : [...presets, preset],
	});
}

export const removePreset = (appid: number, id: string) =>
	updatePresets(appid, { presets: getPresets(appid).presets.filter((p) => p.id !== id) });

/**
 * The default preset is the one matching the game's launch options. It isn't stored, so it
 * can't disagree with what Steam will actually use.
 */
export const findDefault = (presets: Preset[], current: string | undefined) => presets.find((p) => p.options === current);

/** Moves a preset to the position `to`; out of range positions are ignored. */
export function movePreset(appid: number, id: string, to: number): void {
	const presets = [...getPresets(appid).presets];
	const from = presets.findIndex((p) => p.id === id);
	if (from < 0 || to === from || to < 0 || to >= presets.length) return;
	presets.splice(to, 0, ...presets.splice(from, 1));
	updatePresets(appid, { presets });
}

/** Re-renders on every change; false until the config has been read. */
function useStore(): boolean {
	useSyncExternalStore(subscribe, () => revision);
	return loaded;
}

export const usePresets = (appid: number) => (useStore() ? getPresets(appid) : undefined);

export const useSettings = () => (useStore() ? getSettings() : undefined);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
