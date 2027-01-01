export function mountNimbleDock(frame: HTMLIFrameElement, panel: HTMLElement, dock: HTMLElement, diceRoller: HTMLDetailsElement | null) {
	const touch = matchMedia('(any-pointer: coarse)');
	const viewport = window.visualViewport;
	const header = document.querySelector('body > header');
	const editing = 'textarea, input:not([type]), input:is([type="text"], [type="number"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="password"]), [contenteditable]:not([contenteditable="false"])';
	let disconnect = () => {};

	function connect() {
		disconnect();
		dock.hidden = true;
		if (diceRoller && dock.contains(diceRoller)) dock.before(diceRoller);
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
		let active = false;
		let stickyOffset = 0;
		let stickyFrame: number | undefined;
		const syncSticky = () => {
			if (stickyFrame !== undefined) return;
			stickyFrame = requestAnimationFrame(() => {
				stickyFrame = undefined;
				let offset = 0;
				if (active && !mobile.matches && !creator.hasAttribute('open')) {
					// The iframe is sized to its content, so the Tavern page owns the scroll.
					const dockRect = source.getBoundingClientRect();
					const naturalTop = dockRect.top - stickyOffset;
					const headerBottom = Math.max(viewport?.offsetTop ?? 0, header?.getBoundingClientRect().bottom ?? 0);
					const travel = playBody.getBoundingClientRect().bottom - naturalTop - dockRect.height;
					offset = Math.max(0, Math.min(travel, headerBottom - frame.getBoundingClientRect().top - naturalTop));
				}
				if (offset === stickyOffset) return;
				stickyOffset = offset;
				if (offset) source.style.setProperty('--tavern-dock-offset', `${offset}px`);
				else source.style.removeProperty('--tavern-dock-offset');
				source.classList.toggle('tavern-dock-pinned', offset > 0);
			});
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
			active = loaded && !panel.hidden && !view.hidden && !sheet.hidden;
			const blocked = creator.hasAttribute('open') || keyboard;
			dock.hidden = !active || !mobile.matches || blocked;
			if (diceRoller) {
				if (mobile.matches && bottomRow.isConnected && diceRoller.parentElement !== bottomRow) {
					bottomRow.append(diceRoller);
				} else if (!mobile.matches && dock.contains(diceRoller)) {
					dock.before(diceRoller);
				}
				diceRoller.hidden = !active || blocked;
				if (!active) diceRoller.open = false;
			}
			panel.classList.toggle('has-nimble-dock', active && mobile.matches);
			syncSticky();
		};
		const sync = () => {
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
		for (const element of [sheet, view, creator, panel]) state.observe(element, { attributes: true, attributeFilter: ['hidden', 'open'] });
		const resize = new ResizeObserver(() => {
			if (!dock.hidden) {
				const height = `${dock.offsetHeight}px`;
				panel.style.setProperty('--nimble-dock-height', height);
				dock.style.setProperty('--nimble-dock-height', height);
			}
			syncSticky();
		});
		for (const element of [dock, frame, source, playBody, ...(header ? [header] : [])]) {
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
		viewport?.addEventListener('scroll', syncSticky);
		window.addEventListener('scroll', syncSticky, { passive: true });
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
			if (stickyFrame !== undefined) cancelAnimationFrame(stickyFrame);
			source.style.removeProperty('--tavern-dock-offset');
			source.classList.remove('tavern-dock-pinned');
			encounterParent.insertBefore(sourceEncounter, afterEncounter);
			for (const target of [doc, document]) {
				target.removeEventListener('focusin', focus);
				target.removeEventListener('focusout', focus);
			}
			viewport?.removeEventListener('resize', update);
			viewport?.removeEventListener('scroll', syncSticky);
			window.removeEventListener('scroll', syncSticky);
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
