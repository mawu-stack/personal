/* A4:BEGIN */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const persona = 'You are K.E.A.N., a fictional digital study guide. Explain cybersecurity concepts clearly. Never claim to be a real person.';

  function boot() {
    const frame = $('a4-avatar');
    if (!frame || !window.Assignment4) return;
    const consent = $('a4-photo-consent');
    const field = document.createElement('label');
    field.textContent = 'Import an externally generated avatar MP4 (up to 20 MB) ';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/mp4,.mp4';
    field.append(input);
    const player = document.createElement('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'metadata';
    player.style.maxWidth = '100%';
    player.hidden = true;
    player.setAttribute('aria-label', 'Imported avatar video');
    const notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    $('a4-generation-status').after(field, notice);
    frame.append(player);
    let url = null;
    let imported = false;
    let request = 0;

    function clear() {
      if (imported) window.Assignment4.clearImportedAvatar();
      imported = false;
      player.pause();
      player.removeAttribute('src');
      player.hidden = true;
      if (url) {
        player.load();
        URL.revokeObjectURL(url);
      }
      url = null;
      input.value = '';
      notice.textContent = '';
    }

    input.addEventListener('change', () => {
      const file = input.files[0];
      clear();
      if (!file) return;
      if (!window.Assignment4.valid() || !consent.checked) {
        notice.textContent = 'Sign in and confirm you have permission before importing.';
        return;
      }
      if (file.type !== 'video/mp4' || !file.size || file.size > 20 * 1024 * 1024) {
        notice.textContent = 'Choose a nonempty MP4 of 20 MB or less.';
        return;
      }
      url = URL.createObjectURL(file);
      player.src = url;
      notice.textContent = 'Checking video…';
    });
    player.addEventListener('loadedmetadata', () => {
      if (!url || !window.Assignment4.valid() || !consent.checked) return;
      if (!player.videoWidth) {
        clear();
        notice.textContent = 'Choose an MP4 with a video track.';
        return;
      }
      player.hidden = false;
      imported = true;
      notice.textContent = 'AI-generated digital person · imported file, origin supplied by you.';
      window.Assignment4.acceptImportedAvatar();
    });
    player.addEventListener('error', () => {
      if (!url) return;
      clear();
      notice.textContent = 'The browser could not play this MP4.';
    });
    document.addEventListener('kean:a4-media-reset', clear);
    document.addEventListener('kean:session-end', () => { request++; clear(); });
    window.addEventListener('pagehide', clear);

    async function ask(question) {
      if (!window.Assignment4.valid()) return;
      const id = ++request;
      const token = window.currentSessionToken;
      const text = question.trim().slice(0, 600);
      if (!text) return;
      if (window.KEAN?.music?.accepts(text)) return window.routeCommand(text, { source: 'typed' });
      window.switchTab('tab-8');
      document.dispatchEvent(new CustomEvent('kean:command-start'));
      const answer = await window.A8Education.answer(text, { persona }, []);
      if (id !== request || token !== window.currentSessionToken || !window.Assignment4.valid()) return;
      window.keanSpeak?.(answer.text);
      document.dispatchEvent(new CustomEvent('kean:answer', {
        detail: { text: answer.text, kind: answer.source.startsWith('Connected provider') ? 'live' : 'local' }
      }));
    }
    window.askKeanDigitalPerson = ask;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'stride-action-btn';
    button.textContent = 'Ask digital person';
    button.addEventListener('click', () => ask($('a4-question').value));
    $('a4-question-form').append(button);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
/* A4:END */
