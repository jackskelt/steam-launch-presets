// Drag to reorder, built on pointer events: HTML5 drag and drop had no effect in the
// Steam client, and Millennium's ReorderableList only moves items with a gamepad.
import { type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { t } from '../i18n';

interface Props<T extends { id: string }> {
	items: T[];
	onMove: (id: string, to: number) => void;
	children: (item: T) => ReactNode;
}

interface Drag {
	from: number;
	to: number;
}

export function SortableList<T extends { id: string }>({ items, onMove, children }: Props<T>) {
	const [drag, setDrag] = useState<Drag>();
	const rows = useRef<(HTMLDivElement | null)[]>([]);

	/** index of the row under the pointer: the first one whose bottom is below it */
	const rowAt = (y: number) => {
		const index = items.findIndex((_, i) => y < (rows.current[i]?.getBoundingClientRect().bottom ?? 0));
		return index < 0 ? items.length - 1 : index;
	};

	const start = (e: PointerEvent<HTMLElement>, index: number) => {
		if (e.button !== 0) return;
		e.preventDefault();
		// every following pointer event goes to the handle, wherever the pointer is
		e.currentTarget.setPointerCapture(e.pointerId);
		setDrag({ from: index, to: index });
	};

	const move = (e: PointerEvent) => {
		if (!drag) return;
		const to = rowAt(e.clientY);
		if (to !== drag.to) setDrag({ ...drag, to });
	};

	const drop = () => {
		if (drag) onMove(items[drag.from].id, drag.to);
		setDrag(undefined);
	};

	return (
		<>
			{items.map((item, index) => (
				<div
					key={item.id}
					ref={(element) => {
						rows.current[index] = element;
					}}
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: 8,
						marginBottom: 8,
						opacity: drag?.from === index ? 0.4 : 1,
						outline: drag && drag.to === index && drag.from !== index ? '2px solid #1a9fff' : 'none',
					}}
				>
					<span
						tabIndex={0}
						role="button"
						title={t('reorder_hint')}
						aria-label={t('reorder_hint')}
						style={{ cursor: drag ? 'grabbing' : 'grab', padding: '8px', opacity: 0.6, userSelect: 'none', touchAction: 'none' }}
						onPointerDown={(e) => start(e, index)}
						onPointerMove={move}
						onPointerUp={drop}
						onPointerCancel={() => setDrag(undefined)}
						onKeyDown={(e) => {
							const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
							if (!step) return;
							e.preventDefault();
							onMove(item.id, index + step);
						}}
					>
						☰
					</span>
					{children(item)}
				</div>
			))}
		</>
	);
}
