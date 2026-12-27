import { ConfirmModal, DialogButton, DialogButtonPrimary, DialogCheckbox, TextField, showModal } from 'millennium';
import { type ReactElement, useState } from 'react';
import { Key, t } from '../i18n';
import { PresetSummary } from './preset-summary';
import { type AppPresets, type Preset, findDefault, getSettings } from '../store';

// Without bNeverPopOut the dialog may open as a separate, small popup window that
// hides the OK/Cancel footer.
const openModal = (modal: ReactElement, parent?: Window) => showModal(modal, parent, { bNeverPopOut: true });

interface EditorProps {
	titleKey: Key;
	preset: Preset;
	onSave: (preset: Preset) => void;
	/** injected by showModal */
	closeModal?: () => void;
}

function Editor({ titleKey, preset, onSave, closeModal }: EditorProps) {
	const [name, setName] = useState(preset.name);
	const [options, setOptions] = useState(preset.options);

	return (
		<ConfirmModal
			closeModal={closeModal}
			strTitle={t(titleKey)}
			strOKButtonText={t('save')}
			strCancelButtonText={t('cancel')}
			bOKDisabled={!name.trim()}
			onOK={() => onSave({ ...preset, name: name.trim(), options })}
		>
			<TextField label={t('name')} value={name} focusOnMount onChange={(e) => setName(e.target.value)} />
			<TextField
				label={t('launch_options')}
				description={t('launch_options_hint')}
				value={options}
				onChange={(e) => setOptions(e.target.value)}
			/>
		</ConfirmModal>
	);
}

export const editPreset = (props: Omit<EditorProps, 'closeModal'>, parent?: Window) =>
	openModal(<Editor {...props} />, parent);

interface ConfirmRemovalProps {
	preset: Preset;
	onConfirm: () => void;
}

export const confirmRemoval = ({ preset, onConfirm }: ConfirmRemovalProps, parent?: Window) =>
	openModal(
		<ConfirmModal
			strTitle={t('delete_title')}
			strDescription={t('delete_confirm', preset.name)}
			strOKButtonText={t('delete')}
			strCancelButtonText={t('cancel')}
			bDestructiveWarning
			onOK={onConfirm}
		/>,
		parent,
	);

export interface Choice {
	preset: Preset;
	remember: boolean;
}

interface PickerProps {
	game: string;
	data: AppPresets;
	/** the options the game has right now; undefined if they couldn't be read */
	current?: string;
	onPick: (choice: Choice) => void;
	/** injected by showModal */
	closeModal?: () => void;
}

// scrolls to an element once the dialog has had time to be laid out
const reveal = (element: HTMLElement | null) => {
	element?.ownerDocument.defaultView?.setTimeout(() => element.scrollIntoView({ block: 'nearest' }), 50);
};

/** id of the entry that starts the game with the options it already has */
export const CURRENT_ID = '';

function Picker({ game, data, current, onPick, closeModal }: PickerProps) {
	const defaultPreset = findDefault(data.presets, current);
	// options that match no preset get an entry of their own, so they stay the default
	const extra: Preset[] =
		current === undefined || defaultPreset ? [] : [{ id: CURRENT_ID, name: t('default_option'), options: current }];
	const choices = [...extra, ...data.presets];
	const [selected, setSelected] = useState(defaultPreset ?? choices[0]);
	const [remember, setRemember] = useState(false);
	const { preview } = getSettings();

	return (
		<ConfirmModal
			closeModal={closeModal}
			strTitle={t('launch_title', game)}
			strOKButtonText={t('play')}
			strCancelButtonText={t('cancel')}
			onOK={() => onPick({ preset: selected, remember })}
		>
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					gap: 8,
					marginBottom: 16,
					maxHeight: '40vh',
					overflowY: 'auto',
					overflowX: 'hidden',
					// a fixed width (within Steam's 600px dialogs), so long commands can't widen it
					width: 'min(520px, 70vw)',
				}}
			>
				{choices.map((p) => {
					const Button = p.id === selected.id ? DialogButtonPrimary : DialogButton;
					return (
						<div key={p.id} ref={p.id === defaultPreset?.id ? reveal : undefined} style={{ flexShrink: 0 }}>
							<Button
								// "button" keeps a click from submitting the dialog
								type="button"
								onClick={() => setSelected(p)}
								style={{ boxSizing: 'border-box', width: '100%', minWidth: 0, textAlign: 'left', height: 'auto', padding: '8px 12px' }}
							>
								<PresetSummary preset={p} isDefault={p.id === defaultPreset?.id} hideOptions={!preview} />
							</Button>
						</div>
					);
				})}
			</div>
			<DialogCheckbox label={t('remember')} checked={remember} onChange={setRemember} />
		</ConfirmModal>
	);
}

export const pickPreset = (props: Omit<PickerProps, 'closeModal'>, parent: Window) => openModal(<Picker {...props} />, parent);
