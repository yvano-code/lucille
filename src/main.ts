import { mount } from 'svelte';
import './lib/styles/tokens.css';
import './lib/styles/global.css';
import App from './App.svelte';
import { isTauriRuntime } from './lib/engine/storageAdapter';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Root #app element not found');
}

const app = mount(App, { target });

if (typeof window !== 'undefined' && !isTauriRuntime() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  });
}

export default app;
