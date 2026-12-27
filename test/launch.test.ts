// Drives the launch flow against a fake Steam client.
import { beforeEach, expect, mock, test } from 'bun:test';
import type { Choice } from '../frontend/components/modals';

let options = '';
let ran: string[] = [];
let cancelled: number[] = [];
let picker: { current?: string; onPick: (choice: Choice) => void } | undefined;
let start: (actionId: number, gameId: string, action: string, source: number) => void;
let end: (actionId: number) => void;
const stored: Record<string, unknown> = {};

const preset = { id: 'a', name: 'Vulkan', options: '-vulkan' };

mock.module('millennium', () => ({
	pluginConfig: {
		getAll: async () => ({ app_10: { presets: [preset] } }),
		set: async (key: string, value: unknown) => void (stored[key] = value),
	},
}));
mock.module('react', () => ({ useSyncExternalStore: () => 0 }));
mock.module(`${import.meta.dir}/../frontend/components/modals.tsx`, () => ({
	pickPreset: (props: typeof picker) => (picker = props),
}));

const appStore = {
	GetAppOverviewByGameID: (id: string) => ({ appid: Number(id), display_name: 'Game' }),
	GetAppOverviewByAppID: () => ({ BIsShortcut: () => false }),
};
Object.assign(globalThis, {
	window: { appStore, g_PopupManager: { GetExistingPopup: () => ({ m_popup: {} }) } },
	SteamClient: {
		Apps: {
			RegisterForGameActionStart: (callback: typeof start) => (start = callback),
			RegisterForGameActionEnd: (callback: typeof end) => (end = callback),
			RegisterForAppDetails: (_: number, callback: (details: unknown) => void) => {
				queueMicrotask(() => callback({ strLaunchOptions: options }));
				return { unregister() {} };
			},
			SetAppLaunchOptions: (_: number, value: string) => (options = value),
			CancelGameAction: (id: number) => cancelled.push(id),
			RunGame: (gameId: string) => ran.push(gameId),
		},
	},
});

const { watchLaunches } = await import('../frontend/launch');
const { ready, findDefault, getPresets, movePreset, savePreset, updatePresets, updateSettings } = await import('../frontend/store');
await ready;
watchLaunches();

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeEach(() => {
	options = 'typed by hand';
	ran = [];
	cancelled = [];
	picker = undefined;
});

test('a game without presets starts untouched', () => {
	start(1, '99', 'LaunchApp', 100);
	expect(cancelled).toEqual([]);
	expect(picker).toBeUndefined();
});

test('a one-off choice is applied and then the previous options come back', async () => {
	start(2, '10', 'LaunchApp', 100);
	expect(cancelled).toEqual([2]);
	await settle();
	expect(picker!.current).toBe('typed by hand');

	picker!.onPick({ preset, remember: false });
	await settle();
	expect(options).toBe('-vulkan');
	expect(ran).toEqual(['10']);

	// the relaunch is not intercepted again
	start(3, '10', 'LaunchApp', 100);
	expect(cancelled).toEqual([2]);

	end(3);
	await settle();
	expect(options).toBe('typed by hand');
});

test('a remembered choice stays and stops the picker', async () => {
	start(4, '10', 'LaunchApp', 100);
	await settle();
	picker!.onPick({ preset, remember: true });
	await settle();
	expect(options).toBe('-vulkan');
	expect(getPresets(10).ask).toBe(false);

	start(5, '10', 'LaunchApp', 100);
	end(5);
	await settle();
	expect(options).toBe('-vulkan');

	start(6, '10', 'LaunchApp', 100);
	expect(cancelled).toEqual([4]);
});

test('remembering the current options keeps them', async () => {
	updatePresets(10, { ask: true });
	start(7, '10', 'LaunchApp', 100);
	await settle();
	picker!.onPick({ preset: { id: '', name: 'Default', options: 'typed by hand' }, remember: true });
	await settle();
	expect(options).toBe('typed by hand');
	expect(getPresets(10).ask).toBe(false);
});

test('presets can be reordered, stopping at the ends', () => {
	savePreset(10, { id: 'b', name: 'OpenGL', options: '-opengl' });
	const ids = () => getPresets(10).presets.map((p) => p.id);

	movePreset(10, 'b', 0);
	expect(ids()).toEqual(['b', 'a']);
	movePreset(10, 'b', -1);
	movePreset(10, 'b', 2);
	expect(ids()).toEqual(['b', 'a']);
	movePreset(10, 'b', 1);
	expect(ids()).toEqual(['a', 'b']);
});

test('the picker can be turned off for every game', () => {
	updatePresets(10, { ask: true });
	updateSettings({ picker: false });
	start(8, '10', 'LaunchApp', 100);
	expect(cancelled).toEqual([]);
	updateSettings({ picker: true });
});

test('the default preset follows the launch options', () => {
	expect(findDefault([preset], '-vulkan')).toBe(preset);
	expect(findDefault([preset], '')).toBeUndefined();
	expect(findDefault([preset], undefined)).toBeUndefined();
});
