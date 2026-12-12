(() => {
	const profilesURL = '/api/nimble/profiles';

	async function request(options, failureMessage) {
		let response;
		try {
			response = await fetch(profilesURL, {
				...options, credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15000),
			});
		} catch {
			throw new Error(failureMessage);
		}
		if (response.status === 401) {
			throw new Error('Your Tavern session has expired. Sign in again to access your characters.');
		}
		const data = await response.json().catch(() => {
			throw new Error(failureMessage);
		});
		if (!response.ok) {
			const error = new Error(data.error || failureMessage);
			if (response.status === 409 && data.code === 'profile_conflict') error.profileConflict = true;
			throw error;
		}
		return data;
	}

	const { profileScope } = document.currentScript.dataset;
	document.documentElement.classList.toggle('tavern-guest', !profileScope);
	if (profileScope && !location.hash && window.frameElement?.matches('.nimble-reference')) {
		try {
			if (localStorage.getItem('nimble-tavern-guest-draft-v1') ||
				localStorage.getItem(`nimble-last-character:account:${profileScope}`)) {
				history.replaceState(history.state, '', '#character');
			}
		} catch (error) {
			console.warn('Could not read the last Nimble character.', error);
		}
	}
	if (profileScope) window.NimbleProfileStore = {
		scope: profileScope,
		async load() {
			const failure = 'Could not load your Tavern characters.';
			const { profiles } = await request({}, failure);
			if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) throw new Error(failure);
			return profiles;
		},
		async save(name, profile, previousName, revision) {
			const body = JSON.stringify({ name, profile, previousName, revision });
			const result = await request({
				method: 'PUT',
				keepalive: new TextEncoder().encode(body).byteLength <= 64 * 1024,
				headers: { 'Content-Type': 'application/json' },
				body,
			}, 'Could not save your character. Your changes are still on screen; try again.');
			if (typeof result.revision !== 'string' || !result.revision) {
				throw new Error('Could not confirm the saved version. Your changes are still on screen.');
			}
			return result.revision;
		},
		async remove(name, revision) {
			await request({
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name, revision }),
			}, 'Could not delete your character. Try again.');
		},
	};

	document.documentElement.classList.add('tavern-reference');
	if (window.parent !== window) {
		const host = window.parent.document.documentElement;
		const matchTheme = () => document.documentElement.classList.toggle('dark', host.classList.contains('dark'));
		matchTheme();
		new MutationObserver(matchTheme).observe(host, { attributes: true, attributeFilter: ['class'] });
	} else {
		const theme = window.matchMedia('(prefers-color-scheme: dark)');
		const matchTheme = () => document.documentElement.classList.toggle('dark', theme.matches);
		matchTheme();
		theme.addEventListener('change', matchTheme);
	}

	const frame = window.frameElement;
	if (frame?.matches('.nimble-reference')) {
		document.addEventListener('DOMContentLoaded', () => {
			const content = document.querySelector('.page-frame');
			if (!content) return;
			document.documentElement.classList.add('tavern-autosize');
			const syncEditGlow = () => frame.toggleAttribute('data-nimble-editing',
				document.documentElement.classList.contains('nimble-editing'));
			syncEditGlow();
			new MutationObserver(syncEditGlow).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

			const host = window.parent;
			host.addEventListener('focus', () => window.dispatchEvent(new Event('nimble-sheet-return')));
			const viewport = host.visualViewport;
			const header = host.document.querySelector('body > header');
			const creator = document.getElementById('my-create-dialog');
			let pendingCreatorUpdate;
			const updateCreator = () => {
				if (!creator?.open || pendingCreatorUpdate !== undefined) return;
				pendingCreatorUpdate = window.requestAnimationFrame(() => {
					pendingCreatorUpdate = undefined;
					if (!creator.open) return;
					const viewportTop = viewport?.offsetTop ?? 0;
					const top = Math.max(viewportTop, header?.getBoundingClientRect().bottom ?? 0);
					const bottom = viewportTop + (viewport?.height ?? host.innerHeight);
					const rect = frame.getBoundingClientRect();
					const style = document.documentElement.style;
					style.setProperty('--nimble-viewport-top', `${Math.max(0, top - rect.top)}px`);
					style.setProperty('--nimble-viewport-height', `${Math.max(0, bottom - Math.max(top, rect.top))}px`);
				});
			};
			host.addEventListener('scroll', updateCreator, { passive: true });
			host.addEventListener('resize', updateCreator);
			viewport?.addEventListener('resize', updateCreator);
			viewport?.addEventListener('scroll', updateCreator);
			if (header) new ResizeObserver(updateCreator).observe(header);
			if (creator) new MutationObserver(updateCreator).observe(creator, { attributeFilter: ['open'] });

			// Measure the content, not the document viewport, so the iframe can shrink too.
			new ResizeObserver(() => {
				const height = Math.ceil(content.getBoundingClientRect().height);
				if (height > 0) frame.style.setProperty('--nimble-content-height', `${height}px`);
				updateCreator();
			}).observe(content, { box: 'border-box' });
		});
	}
})();
