// "Install on this device": registers the service worker and offers the install button.
(function () {
  'use strict';
  const base = document.currentScript.src;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompt = null;
  const buttons = new Set();
  const show = () => buttons.forEach(b => { b.hidden = standalone(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { prompt = null; buttons.forEach(b => { b.hidden = true; }); });
  function howTo() {
    const th = document.documentElement.lang !== 'en' && localStorage.getItem('rk.lang') !== 'en';
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return th ? 'บน iPhone / iPad: เปิดหน้านี้ใน Safari กดปุ่มแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"' : 'On iPhone / iPad: open this page in Safari, tap Share, then "Add to Home Screen".';
    return th ? 'เปิดเมนูของเบราว์เซอร์ (⋮) แล้วเลือก "ติดตั้งแอป" หรือ "เพิ่มไปยังหน้าจอหลัก"' : 'Open the browser menu (⋮) and choose "Install app" or "Add to Home screen".';
  }
  window.RKInstall = {
    async install() {
      if (!prompt) { alert(howTo()); return; }
      const p = prompt; prompt = null;
      p.prompt();
    },
    /** Keep a button in step: hidden once the app runs installed. */
    watch(b) { buttons.forEach(x => { if (!x.isConnected) buttons.delete(x); }); buttons.add(b); b.hidden = standalone(); b.onclick = () => window.RKInstall.install(); return b; },
    standalone
  };
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register(new URL('sw.js', base).href).catch(() => {});
  show();
})();
