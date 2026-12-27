// Millennium's localization. The released starlight packer (1.1.7) doesn't register the
// `locales/` folder or know these functions yet, so both are done by hand here.
import { getLocalization } from 'millennium';
import brazilian from '../locales/brazilian.json';
import english from '../locales/english.json';

declare module 'millennium' {
	export function getLocalization(pluginName: string): (key: string, ...args: string[]) => string;
}

export type Key = keyof typeof english;

// must match the id in millennium.toml
const PLUGIN_ID = 'dev.jackskelt.launch-presets';

// keyed by Steam's API language codes; Millennium falls back to English
((window as any).MILLENNIUM_PLUGIN_LOCALES ||= {})[PLUGIN_ID] = { english, brazilian, portuguese: brazilian };

/** Translates a key, replacing {0}, {1}, ... with the extra arguments. */
export const t: (key: Key, ...args: string[]) => string = getLocalization(PLUGIN_ID);
