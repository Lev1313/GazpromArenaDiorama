import { startArena } from './core/startArena.js';

const panel = document.getElementById('startup-panel');

await startArena({
  load: () => import('./main.js'),
  ready: () => { panel.hidden = true; },
  failed: (message, error) => {
    document.getElementById('startup-status').textContent = message;
    document.getElementById('startup-retry').hidden = false;
    console.error('Unable to start Gazprom Arena Diorama', error);
  },
});
