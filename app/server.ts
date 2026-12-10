import { withThemeSentry } from '@salla.sa/twilight-theme-engine/sentry/server';
import handler from '@tanstack/react-start/server-entry';
import { installDevForwarder } from './lib/devForwarder';

// Sandboxed containers only (docs/LOCAL-DEV.md); dropped from production builds.
if (import.meta.env.DEV && import.meta.env.VITE_DEV_FORWARDER) {
  installDevForwarder(import.meta.env.VITE_DEV_FORWARDER);
}

export default withThemeSentry(handler, 'raed');
