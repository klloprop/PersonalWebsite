export function mountNimbleDock(frame: HTMLIFrameElement, panel: HTMLElement, dock: HTMLElement, diceRoller: HTMLDetailsElement | null) {
	const touch = matchMedia('(any-pointer: coarse)');
	const viewport = window.visualViewport;
	const header = document.querySelector('body > header');
	const dockHome = document.createComment('Nimble dock');
	dock.before(dockHome);
	const track = document.createElement('div');
	track.className = 'nimble-dock-track';
	panel.append(track);
	const editing = 'textarea, input:not([type]), input:is([type="text"], [type="number"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"]), [contenteditable]:not([contenteditable="false"])';
	let disconnect = () => {};

	function connect() {
		disconnect();
		dock.hidden = true;
		dock.removeAttribute('data-sheet-accent');
		dock.style.removeProperty('--sheet-accent');
		dock.style.removeProperty('--sheet-accent-dark');
		dockHome.after(dock);
		if (diceRoller && dock.contains(diceRoller)) dockHome.before(diceRoller);
		dock.replaceChildren();
		if (diceRoller) diceRoller.hidden = true;
		const doc = frame.contentDocument;
		const source = doc?.querySelector<HTMLElement>('.play-dock');
		const sheet = doc?.getElementById('my-sheet');
		const view = doc?.getElementById('offline-character-view');
		const creator = doc?.getElementById('my-create-dialog');
		const frameWindow = doc?.defaultView;
		if (!doc || !source || !sheet || !view || !creator || !frameWindow) return;

		const clone = document.importNode(source, true);
		const tabs = clone.querySelector<HTMLElement>('.play-tabs');
		const turn = clone.querySelector<HTMLElement>('.play-turn');
		const points = clone.querySelector<HTMLElement>('.play-points');
		const remaining = clone.querySelector('output');
		const sourceTurn = source.querySelector<HTMLElement>('#my-turn');
		const sourceRemaining = source.querySelector('#my-actions-remaining');
		const sourceEncounter = doc.getElementById('my-encounter');
		const encounterParent = sourceEncounter?.parentElement;
		const afterEncounter = sourceEncounter?.nextSibling ?? null;
		const playBody = source.parentElement;
		if (!tabs || !turn || !points || !remaining || !sourceTurn || !sourceRemaining || !sourceEncounter || !encounterParent || !playBody) {
			console.warn('[Nimble] Character dock controls could not be mounted.');
			return;
		}
		const mobile = frameWindow.matchMedia('(max-width: 720px)');
		const encounter = document.importNode(sourceEncounter, true);
		source.append(sourceEncounter);
		dock.append(...clone.children, encounter);
		const inventory = tabs.querySelector('[data-mode="inventory"]');
		const bottomRow = document.createElement('div');
		bottomRow.className = 'play-dock-bottom';
		if (diceRoller && inventory) {
			inventory.replaceWith(bottomRow);
			bottomRow.append(inventory);
		}
		tabs.setAttribute('role', 'group');
		for (const control of dock.querySelectorAll<HTMLButtonElement>('button[id]')) {
			control.dataset.command = control.id;
			control.removeAttribute('id');
			control.removeAttribute('role');
			control.removeAttribute('aria-controls');
			control.removeAttribute('aria-selected');
			control.removeAttribute('tabindex');
		}
		for (const element of dock.querySelectorAll('[id]')) element.removeAttribute('id');
		points.replaceChildren();

		// Use a latch through blur so the bar doesn't flash above a dismissing keyboard.
		let keyboard = false;
		let loaded = true;
		let blurTimer: ReturnType<typeof setTimeout>;
		const measureTrack = () => {
			if (dock.hidden || mobile.matches) return;
			// Keep the in-frame dock's layout space, but let the parent page own sticky positioning.
			const anchor = source.getBoundingClientRect();
			const origin = frame.getBoundingClientRect();
			const container = panel.getBoundingClientRect();
			track.style.setProperty('--dock-top', `${origin.top - container.top + anchor.top}px`);
			track.style.setProperty('--dock-left', `${origin.left - container.left + anchor.left}px`);
			track.style.setProperty('--dock-width', `${anchor.width}px`);
			track.style.setProperty('--dock-travel-height', `${playBody.getBoundingClientRect().bottom - anchor.top}px`);
			track.style.setProperty('--dock-anchor-height', `${anchor.height}px`);
			track.style.setProperty('--dock-header-height', `${header?.getBoundingClientRect().height ?? 0}px`);
		};
		const update = () => {
			const focused = [doc.activeElement, document.activeElement].some(
				(element) => element?.matches(editing) && !element.matches(':disabled, [readonly], [inputmode="none"]'),
			);
			const occluded = !!viewport && Math.abs(viewport.scale - 1) < .01 && window.innerHeight - viewport.height > 100;
			clearTimeout(blurTimer);
			if (focused && (touch.matches || occluded)) {
				keyboard = true;
			} else if (keyboard && !occluded) {
				blurTimer = setTimeout(() => {
					keyboard = false;
					update();
				}, 250);
			}
			const active = loaded && !panel.hidden && !view.hidden && !sheet.hidden;
			const blocked = creator.hasAttribute('open') || keyboard;
			if (mobile.matches) {
				if (dock.parentElement === track) dockHome.after(dock);
			} else if (dock.parentElement !== track) {
				track.append(dock);
			}
			dock.hidden = !active || (mobile.matches ? blocked : creator.hasAttribute('open'));
			if (diceRoller) {
				if (mobile.matches && bottomRow.isConnected && diceRoller.parentElement !== bottomRow) {
					bottomRow.append(diceRoller);
				} else if (!mobile.matches && dock.contains(diceRoller)) {
					dockHome.before(diceRoller);
				}
				diceRoller.hidden = !active || blocked;
				if (!active) diceRoller.open = false;
			}
			panel.classList.toggle('has-nimble-dock', active && mobile.matches);
			measureTrack();
		};
		const sync = () => {
			const accent = sheet.style.getPropertyValue('--sheet-accent');
			dock.toggleAttribute('data-sheet-accent', Boolean(accent));
			if (accent) dock.style.setProperty('--sheet-accent', accent);
			else dock.style.removeProperty('--sheet-accent');
			const darkAccent = sheet.style.getPropertyValue('--sheet-accent-dark');
			if (darkAccent) dock.style.setProperty('--sheet-accent-dark', darkAccent);
			else dock.style.removeProperty('--sheet-accent-dark');
			for (const tab of tabs.querySelectorAll<HTMLButtonElement>('button[data-command]')) {
				tab.setAttribute('aria-pressed', String(doc.getElementById(tab.dataset.command ?? '')?.getAttribute('aria-selected') === 'true'));
			}
			for (const button of dock.querySelectorAll<HTMLButtonElement>('button[data-command]')) {
				button.disabled = doc.getElementById(button.dataset.command ?? '')?.matches(':disabled') ?? true;
			}
			turn.hidden = sourceTurn.hidden;
			encounter.hidden = sourceEncounter.hidden;
			const count = sourceRemaining.textContent;
			if (remaining.textContent !== count) remaining.textContent = count;
			const actions = source.querySelectorAll<HTMLButtonElement>('.play-point');
			while (points.childElementCount > actions.length) points.lastElementChild?.remove();
			actions.forEach((action, index) => {
				let button = points.querySelectorAll('button')[index];
				if (!button) {
					button = document.createElement('button');
					button.type = 'button';
					button.className = 'play-point';
					button.dataset.point = String(index);
					points.append(button);
				}
				button.disabled = action.disabled;
				for (const attr of ['aria-label', 'aria-pressed']) button.setAttribute(attr, action.getAttribute(attr) ?? '');
			});
			update();
		};
		const click = (event: MouseEvent) => {
			const button = event.target instanceof Element ? event.target.closest('button') : null;
			if (!button || dock.hidden) return;
			if (button.dataset.command) doc.getElementById(button.dataset.command)?.click();
			if (button.dataset.point !== undefined) source.querySelectorAll<HTMLButtonElement>('.play-point')[Number(button.dataset.point)]?.click();
		};
		const state = new MutationObserver(sync);
		state.observe(source, { attributes: true, attributeFilter: ['aria-selected', 'aria-pressed', 'aria-label', 'disabled', 'hidden'], characterData: true, childList: true, subtree: true });
		for (const element of [view, creator, panel]) state.observe(element, { attributes: true, attributeFilter: ['hidden', 'open'] });
		state.observe(sheet, { attributes: true, attributeFilter: ['hidden', 'style'] });
		const resize = new ResizeObserver(() => {
			if (!dock.hidden && mobile.matches) {
				const height = `${dock.offsetHeight}px`;
				panel.style.setProperty('--nimble-dock-height', height);
				dock.style.setProperty('--nimble-dock-height', height);
			}
			measureTrack();
		});
		for (const element of [dock, panel, frame, source, playBody, ...(header ? [header] : [])]) {
			resize.observe(element, { box: 'border-box' });
		}
		const focus = () => queueMicrotask(update);
		const pagehide = () => { loaded = false; update(); };
		const pageshow = () => { loaded = true; update(); };
		for (const target of [doc, document]) {
			target.addEventListener('focusin', focus);
			target.addEventListener('focusout', focus);
		}
		viewport?.addEventListener('resize', update);
		mobile.addEventListener('change', update);
		frameWindow.addEventListener('pagehide', pagehide);
		frameWindow.addEventListener('pageshow', pageshow);
		dock.addEventListener('click', click);
		doc.documentElement.classList.add('tavern-host-dock');
		sync();
		disconnect = () => {
			state.disconnect();
			resize.disconnect();
			clearTimeout(blurTimer);
			encounterParent.insertBefore(sourceEncounter, afterEncounter);
			for (const target of [doc, document]) {
				target.removeEventListener('focusin', focus);
				target.removeEventListener('focusout', focus);
			}
			viewport?.removeEventListener('resize', update);
			mobile.removeEventListener('change', update);
			frameWindow.removeEventListener('pagehide', pagehide);
			frameWindow.removeEventListener('pageshow', pageshow);
			dock.removeEventListener('click', click);
			doc.documentElement.classList.remove('tavern-host-dock');
			panel.classList.remove('has-nimble-dock');
		};
	}

	frame.addEventListener('load', connect);
	connect();
}
