import type { APIRoute, GetStaticPaths } from 'astro';
import { nimbleArtwork } from '../../lib/nimble-hosted-reference';

export const prerender = true;

export const getStaticPaths = (() =>
	[...nimbleArtwork].map(([hash, base64]) => ({ params: { hash }, props: { base64 } }))
) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
	new Response(Uint8Array.from(Buffer.from(props.base64, 'base64')), {
		headers: {
			'Content-Type': 'image/png',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	});
