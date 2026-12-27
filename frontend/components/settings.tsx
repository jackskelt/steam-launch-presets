import { Field, ToggleField } from 'millennium';
import { Key, t } from '../i18n';
import { Settings, updateSettings, useSettings } from '../store';

const options: [keyof Settings, Key, Key][] = [
	['picker', 'setting_picker', 'setting_picker_text'],
	['preview', 'setting_preview', 'setting_preview_text'],
	['focus', 'setting_focus', 'setting_focus_text'],
];

/** The plugin's page in Millennium's settings. */
export function SettingsPage() {
	const settings = useSettings();

	return (
		<>
			<Field label={t('how_to_use')} description={t('how_to_use_text')} />
			{settings &&
				options.map(([name, label, description]) => (
					<ToggleField
						key={name}
						label={t(label)}
						description={t(description)}
						checked={settings[name]}
						onChange={(value) => updateSettings({ [name]: value })}
					/>
				))}
		</>
	);
}
