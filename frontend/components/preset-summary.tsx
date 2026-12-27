import type { CSSProperties } from 'react';
import { t } from '../i18n';
import type { Preset } from '../store';

const oneLine: CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

interface Props {
	preset: Preset;
	isDefault: boolean;
	hideOptions?: boolean;
}

/** Name and options on one line each; hovering shows the full command. */
export function PresetSummary({ preset, isDefault, hideOptions }: Props) {
	const options = preset.options || t('no_options');

	return (
		<div title={hideOptions ? undefined : options} style={{ minWidth: 0 }}>
			<div style={{ display: 'flex', gap: 4 }}>
				<span style={oneLine}>{preset.name}</span>
				{isDefault && <span style={{ flexShrink: 0 }}>{t('default_tag')}</span>}
			</div>
			{!hideOptions && <div style={{ ...oneLine, opacity: 0.7, fontSize: 12 }}>{options}</div>}
		</div>
	);
}
