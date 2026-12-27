// Asks for a preset when a game is launched: the launch is cancelled, the chosen
// options are written and the game is started again.
import { Choice, pickPreset } from './components/modals';
import { bringToFront, getAppByGameId, getMainWindow, getOptions, setOptions } from './steam';
import { getPresets, getSettings, updatePresets } from './store';

interface Restore {
	appid: number;
	options: string;
}

/** games we are starting ourselves, with what to restore afterwards */
const relaunches = new Map<string, Restore | undefined>();
/** restores waiting for their game action to end */
const restores = new Map<number, Restore>();

async function launch(gameId: string, appid: number, source: number, before: string | undefined, { preset, remember }: Choice) {
	// a choice that is not remembered applies to this run only
	let restore: Restore | undefined;
	if (remember) {
		updatePresets(appid, { ask: false });
	} else if (before !== undefined && before !== preset.options) {
		restore = { appid, options: before };
	}

	await setOptions(appid, preset.options);

	// marks the launch below as ours, so it isn't intercepted again
	relaunches.set(gameId, restore);
	SteamClient.Apps.RunGame(gameId, '', -1, source);
}

async function onStart(actionId: number, gameId: string, action: string, source: number) {
	if (action !== 'LaunchApp') return;

	if (relaunches.has(gameId)) {
		const restore = relaunches.get(gameId);
		relaunches.delete(gameId);
		if (restore) restores.set(actionId, restore);
		return;
	}

	const app = getAppByGameId(gameId);
	if (!app) return;

	// everything up to the cancel is synchronous, so Steam can't move on with the launch
	const data = getPresets(app.appid);
	const settings = getSettings();
	const parent = getMainWindow();
	// without a window for the picker, let the game start as usual
	if (!settings.picker || !data.ask || data.presets.length === 0 || !parent) return;

	SteamClient.Apps.CancelGameAction(actionId);
	// the game may have been started from a shortcut while Steam was in the background
	if (settings.focus) bringToFront(parent);

	// if the current options can't be read, still offer the presets
	let current: string | undefined;
	try {
		current = await getOptions(app.appid);
	} catch (e) {
		console.warn(e);
	}
	pickPreset(
		{ game: app.display_name, data, current, onPick: (choice) => launch(gameId, app.appid, source, current, choice) },
		parent,
	);
}

function onEnd(actionId: number) {
	const restore = restores.get(actionId);
	if (!restore) return;
	restores.delete(actionId);
	setOptions(restore.appid, restore.options);
}

export function watchLaunches() {
	SteamClient.Apps.RegisterForGameActionStart(onStart);
	SteamClient.Apps.RegisterForGameActionEnd(onEnd);
}
