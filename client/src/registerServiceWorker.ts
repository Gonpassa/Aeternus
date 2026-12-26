// Registered once the page has loaded so it never competes with the first paint. Only the
// production build ships a worker: the dev server has no sw.js.
export const registerServiceWorker = (): void => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
};
