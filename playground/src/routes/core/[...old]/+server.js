import { redirect } from '@sveltejs/kit';

// the old site was at /core/, its links go home
export const prerender = true;
export const trailingSlash = 'always';
export const entries = () => ['', 'examples', 'docs'].map(old => ({ old }));
export const GET = () => redirect(301, '/');
