import type { BootApi } from './boot.d';

/** boot.js is a classic script in <head>; this gives typed access and a fallback for tests. */
export const Boot: BootApi = window.Boot;
