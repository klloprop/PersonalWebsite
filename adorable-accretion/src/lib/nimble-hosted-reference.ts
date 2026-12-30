import { createHash } from 'node:crypto';
import reference from '../../../NimbleApp/Nimble-Spellbook-Offline.html?raw';

const artwork = new Map<string, string>();

// Keep one source of truth for the exact artwork in both builds, including the
// smaller emblems generated for character creation in the offline bundle.
export const hostedReference = reference.replace(
	/url\(data:image\/png;base64,([A-Za-z0-9+/=]+)\)/g,
	(_, base64: string) => {
		const hash = createHash('sha256').update(base64).digest('hex');
		artwork.set(hash, base64);
		return `url(/nimble-artwork/${hash}.png)`;
	},
);

export const nimbleArtwork = artwork;
