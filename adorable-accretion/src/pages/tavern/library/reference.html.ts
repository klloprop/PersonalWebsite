import type { APIRoute } from 'astro';
import reference from '../../../../../NimbleApp/Nimble-Spellbook-Offline.html?raw';
import accountScript from '../../../lib/nimble-frame.js?raw';
import tavernStyle from '../../../styles/nimble-frame.css?raw';

export const prerender = false;

const hostedReference = reference.replace('</head>', () => `<style>${tavernStyle}</style>\n</head>`);
const accountReference = hostedReference
	.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*)"/, "$1; connect-src 'self'\"");

const guestReference = hostedReference
	.replace(/<!-- character-view-start -->[\s\S]*?<!-- character-view-end -->/, '')
	.replace(/<script id="offline-(?:features|origins|character-script)"[^>]*>[\s\S]*?<\/script>/g, '')
	.replace(/<a href="#character">My Character<\/a>/g, '<a href="/tavern/login" target="_top">Sign in for My Character</a>');

export const GET: APIRoute = ({ locals }) => {
	const profileScope = locals.user && encodeURIComponent(locals.user.username);
	const base = profileScope ? accountReference : guestReference;
	const profileAttribute = profileScope ? ` data-profile-scope="${profileScope}"` : '';
	const html = base.replace('</head>', () => `<script${profileAttribute}>${accountScript}</script>\n</head>`);
	return new Response(html, {
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Cache-Control': 'private, no-store',
			'Content-Security-Policy': "frame-ancestors 'self'",
			'X-Frame-Options': 'SAMEORIGIN',
		},
	});
};
