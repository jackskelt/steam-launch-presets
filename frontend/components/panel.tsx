import { DialogButton, ToggleField } from 'millennium';
import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { confirmRemoval, editPreset } from './modals';
import { PresetSummary } from './preset-summary';
import { SortableList } from './sortable-list';
import { setOptions, watchOptions } from '../steam';
import { Preset, findDefault, movePreset, newId, removePreset, savePreset, updatePresets, usePresets, useSettings } from '../store';

const buttonStyle = { width: 'auto', minWidth: 0, padding: '0 12px' };

/** Shown below "Launch Options" in a game's Properties window. */
export function PresetsPanel({ appid }: { appid: number }) {
	const data = usePresets(appid);
	const pickerDisabled = useSettings()?.picker === false;
	const [current, setCurrent] = useState<string>();
	const root = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const handle = watchOptions(appid, setCurrent);
		return () => handle.unregister();
	}, [appid]);

	// the Properties window is a popup: modals have to open inside it
	const dialogParent = () => root.current?.ownerDocument.defaultView ?? undefined;

	const defaultId = data && findDefault(data.presets, current)?.id;

	const save = (preset: Preset) => {
		savePreset(appid, preset);
		// editing the default preset changes the game's options along with it
		if (preset.id === defaultId) setOptions(appid, preset.options);
	};

	const create = (options: string) =>
		editPreset({ titleKey: 'new_preset', preset: { id: newId(), name: '', options }, onSave: save }, dialogParent());

	return (
		<div ref={root} style={{ marginTop: 16 }}>
			{data && (
				<>
					<div style={{ fontWeight: 'bold', marginBottom: 8 }}>{t('presets')}</div>
					<SortableList items={data.presets} onMove={(id, to) => movePreset(appid, id, to)}>
						{(preset) => {
							const isDefault = preset.id === defaultId;
							return (
								<>
									<div style={{ flex: 1, minWidth: 0 }}>
										<PresetSummary preset={preset} isDefault={isDefault} />
									</div>
									<DialogButton style={buttonStyle} disabled={current === preset.options} onClick={() => setOptions(appid, preset.options)}>
										{t('set_default')}
									</DialogButton>
									<DialogButton style={buttonStyle} onClick={() => editPreset({ titleKey: 'edit_preset', preset, onSave: save }, dialogParent())}>
										{t('edit')}
									</DialogButton>
									<DialogButton
										style={buttonStyle}
										onClick={() => confirmRemoval({ preset, onConfirm: () => removePreset(appid, preset.id) }, dialogParent())}
									>
										{t('delete')}
									</DialogButton>
								</>
							);
						}}
					</SortableList>
					<div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
						<DialogButton style={buttonStyle} onClick={() => create('')}>
							{t('new_preset')}
						</DialogButton>
						<DialogButton style={buttonStyle} disabled={!current} onClick={() => create(current ?? '')}>
							{t('save_current')}
						</DialogButton>
					</div>
					{data.presets.length > 0 && (
						<ToggleField
							label={t('ask_on_launch')}
							description={pickerDisabled ? t('picker_disabled') : undefined}
							disabled={pickerDisabled}
							checked={data.ask}
							onChange={(ask) => updatePresets(appid, { ask })}
						/>
					)}
				</>
			)}
		</div>
	);
}
