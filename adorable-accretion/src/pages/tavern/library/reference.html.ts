import type { APIRoute } from 'astro';
import { hostedReference } from '../../../lib/nimble-hosted-reference';
import accountScript from '../../../lib/nimble-frame.js?raw';
import tavernStyle from '../../../styles/nimble-frame.css?raw';

export const prerender = false;

const tavernReference = hostedReference.replace('img-src data:', "img-src data: 'self'")
	.replace('</head>', () => `<style>${tavernStyle}</style>\n</head>`);
const accountReference = tavernReference
	.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*)"/, "$1; connect-src 'self'\"");

export const GET: APIRoute = ({ locals }) => {
	const profileScope = locals.user && encodeURIComponent(locals.user.username);
	const base = profileScope ? accountReference : tavernReference;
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
