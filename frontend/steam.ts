// Everything the plugin needs from the Steam client internals.

interface AppOverview {
	appid: number;
	display_name: string;
	BIsShortcut(): boolean;
}

// the SDK types don't cover these
const internals = () =>
	window as unknown as {
		appStore: {
			GetAppOverviewByAppID(appid: number): AppOverview | null;
			GetAppOverviewByGameID(gameId: string): AppOverview | null;
		};
		g_PopupManager?: { GetExistingPopup(name: string): { m_popup?: SteamWindow } | undefined };
	};

export type SteamWindow = Window & { SteamClient?: typeof SteamClient };

export const getAppByGameId = (gameId: string) => internals().appStore.GetAppOverviewByGameID(gameId);

/** Watches the app details, which include the current launch options. */
export function watchOptions(appid: number, onChange: (options: string) => void) {
	return SteamClient.Apps.RegisterForAppDetails(appid, (details) => onChange(details.strLaunchOptions ?? ''));
}

/** Resolves with the first launch options that satisfy `accept`. */
function waitForOptions(appid: number, accept: (options: string) => boolean, timeoutMs: number): Promise<string> {
	return new Promise((resolve, reject) => {
		const stop = () => {
			clearTimeout(timer);
			// deferred: the callback may run before `handle` is assigned
			queueMicrotask(() => handle.unregister());
		};
		const timer = setTimeout(() => {
			stop();
			reject(new Error(`timed out waiting for the launch options of app ${appid}`));
		}, timeoutMs);
		const handle = watchOptions(appid, (options) => {
			if (!accept(options)) return;
			stop();
			resolve(options);
		});
	});
}

export const getOptions = (appid: number) => waitForOptions(appid, () => true, 3000);

/** Writes the options and waits for Steam to confirm them. */
export async function setOptions(appid: number, options: string): Promise<void> {
	if (internals().appStore.GetAppOverviewByAppID(appid)?.BIsShortcut()) SteamClient.Apps.SetShortcutLaunchOptions(appid, options);
	else SteamClient.Apps.SetAppLaunchOptions(appid, options);

	await waitForOptions(appid, (current) => current === options, 2000).catch((e) => console.warn(e));
}

// showModal's default parent lookup is meant for Big Picture and can throw on desktop,
// so dialogs that are not tied to another window are parented to this one explicitly.
export const getMainWindow = () => internals().g_PopupManager?.GetExistingPopup('SP Desktop_uid0')?.m_popup;

export const bringToFront = (target: SteamWindow) => target.SteamClient?.Window.BringToFront();
