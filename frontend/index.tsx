import { IconsModule, definePlugin } from 'millennium';
import { watchLaunches } from './launch';
import { PresetsPanel } from './components/panel';
import { SettingsPage } from './components/settings';

/**
 * Used by the patches in backend/main.lua as `#{{self}}.presets.Panel`.
 * @ffi
 */
export const presets = { Panel: PresetsPanel };

export default definePlugin(() => {
	watchLaunches();

	return {
		title: 'Launch Presets',
		icon: <IconsModule.Settings />,
		content: <SettingsPage />,
	};
});
