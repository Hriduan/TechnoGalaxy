// Opens the configured Google CMP; never grants advertising permission.
(() => {
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  let ready = false;
  const status = message => document.querySelectorAll('[data-privacy-status]').forEach(node => { node.textContent = message; });
  window.googlefc.callbackQueue.push({CONSENT_API_READY: () => {
    ready = typeof window.googlefc.showRevocationMessage === 'function';
    if (ready) status('You can review or withdraw your advertising consent using Privacy and cookie settings.');
  }});
  document.addEventListener('click', event => {
    const control = event.target.closest?.('[data-privacy-settings]');
    if (!control) return;
    if (ready && typeof window.googlefc.showRevocationMessage === 'function') {
      try { window.googlefc.showRevocationMessage(); event.preventDefault(); return; }
      catch { ready = false; }
    }
    // Footer links navigate to the policy if the CMP is not installed/available.
    if (control.tagName === 'BUTTON') {
      event.preventDefault();
      status('The consent service is not available for this visit. No consent choice has been changed. Use the advertising opt-out links above, your browser cookie controls, or contact us for help.');
    }
  });
})();
