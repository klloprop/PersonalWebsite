import { defineMiddleware } from 'astro:middleware';
import { getSession } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname } = context.url;

	// Resolve session from cookie (skipped when no cookie is present,
	// so static/prerendered routes are unaffected at build time).
	const sessionToken = context.cookies.get('session')?.value;
	if (sessionToken) {
		const session = await getSession(sessionToken);
		if (session) {
			context.locals.user = {
				username: session.username,
				role: session.role,
				sessionStartedAt: session.createdAt,
			};
		}
	}

	// ---- Protected: authenticated users only ----
	const publicLibrary =
		((pathname === '/tavern/library' || pathname === '/tavern/library/') &&
			!['files', 'characters'].includes(context.url.searchParams.get('view') ?? '')) ||
		pathname === '/tavern/library/reference.html';
	const needsAuth =
		(pathname.startsWith('/tavern/library') && !publicLibrary) ||
		pathname.startsWith('/tavern/edit') ||
		pathname.startsWith('/api/nimble/') ||
		pathname.startsWith('/api/content');

	if (needsAuth && !context.locals.user) {
		if (pathname.startsWith('/api/')) {
			return new Response(JSON.stringify({ error: 'Unauthorized' }), {
				status: 401,
				headers: { 'Content-Type': 'application/json' },
			});
		}
		return context.redirect('/tavern/login');
	}

	// ---- Protected: admin only (except the one-time setup route) ----
	const needsAdmin =
		(pathname.startsWith('/tavern/admin') ||
		pathname.startsWith('/api/admin')) &&
		pathname !== '/api/admin/setup';

	if (needsAdmin) {
		if (!context.locals.user || context.locals.user.role !== 'admin') {
			if (pathname.startsWith('/api/')) {
				return new Response(JSON.stringify({ error: 'Forbidden' }), {
					status: 403,
					headers: { 'Content-Type': 'application/json' },
				});
			}
			return context.redirect('/tavern/login');
		}
	}

	return next();
});
