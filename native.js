/* ============================================================
   Bitcycling — native bridge (Capacitor Android / iOS)
   ------------------------------------------------------------
   On the web this file is a no-op (BCNative.isNative === false),
   so the PWA keeps using the browser APIs. Inside the packaged
   Android/iOS apps it wires the few capabilities a WebView does
   not provide on its own:
     · local device notifications (Capacitor LocalNotifications)
     · native share sheet for the ride summary PNG (Filesystem + Share)
   Camera (getUserMedia), file/camera picker and geolocation are
   provided by the Capacitor WebView itself once the app holds the
   runtime permissions declared in AndroidManifest.xml / Info.plist.
   ============================================================ */
window.BCNative = (() => {
  const C = window.Capacitor;
  const isNative = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());

  const methodDef = (plugin, method) => {
    const headers = (C && C.PluginHeaders) || [];
    const def = headers.find(p => p.name === plugin);
    return def && (def.methods || []).find(m => m.name === method);
  };
  const has = (plugin, method) => !!methodDef(plugin, method);

  /* promise-style plugin call, rejected when the plugin/method is missing */
  const call = (plugin, method, options) => {
    if (!isNative || !has(plugin, method)) {
      return Promise.reject(new Error(`${plugin}.${method} unavailable`));
    }
    return C.nativePromise(plugin, method, options || {});
  };

  let nextId = 1;
  const granted = p => !!(p && (p.display === 'granted' || p.notifications === 'granted'));

  async function checkNotifPermission() {
    try { return granted(await call('LocalNotifications', 'checkPermissions')); }
    catch { return false; }
  }
  async function requestNotifPermission() {
    try { return granted(await call('LocalNotifications', 'requestPermissions')); }
    catch { return false; }
  }
  async function notify(title, body) {
    try {
      if (!(await checkNotifPermission())) return false;
      const id = (Date.now() % 100000) * 10 + (nextId++ % 10);
      // isExactNotification:false -> the plugin posts immediately instead of sending
      // the user to the Android "Alarms & reminders" settings screen for exact alarms
      await call('LocalNotifications', 'schedule', {
        notifications: [{ id, title: title || 'Bitcycling', body: body || '', isExactNotification: false }]
      });
      return true;
    } catch { return false; }
  }
  /* dataUrl: canvas PNG data URL; shares the file through the OS share sheet */
  async function shareImage(dataUrl, filename, title, text) {
    try {
      const b64 = String(dataUrl || '').split(',')[1];
      if (!b64) return false;
      const file = await call('Filesystem', 'writeFile', {
        path: filename || 'bitcycling.png', data: b64, directory: 'CACHE'
      });
      if (!file || !file.uri) return false;
      try {
        await call('Share', 'share', { title: title || 'Bitcycling', text: text || '', url: file.uri, dialogTitle: title || 'Share' });
      } catch (err) {
        // closing the OS share sheet rejects with "Share canceled" — the user
        // cancelled on purpose, so this is not an error
        if (err && /cancel/i.test(err.message || String(err))) return true;
        return false;
      }
      return true;
    } catch { return false; }
  }

  /* native UI wording: the settings row is not a browser inside the app */
  if (isNative && typeof document !== 'undefined') {
    const rename = () => {
      const b = document.querySelector('#osNotifBtn b');
      if (b) b.textContent = 'Device notifications';
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rename);
    else rename();
  }

  return { isNative, call, has, notify, checkNotifPermission, requestNotifPermission, shareImage };
})();
