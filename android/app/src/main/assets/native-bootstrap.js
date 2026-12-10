(function () {
  'use strict';
  window.__QINGLAN_NATIVE__ = true;
  var pending = new Map(), serial = 0;
  window.AndroidBridge = { postMessage: function (message) { window.QinglanNative.postMessage(message); }, onmessage: null };
  window.__qinglanNativeReceive = function (data) {
    try {
      var value = JSON.parse(data), waiter = pending.get(value.id);
      if (waiter) { pending.delete(value.id); clearTimeout(waiter.timer); value.error ? waiter.reject(new Error(value.error)) : waiter.resolve(value.result); }
      else if (window.AndroidBridge.onmessage) window.AndroidBridge.onmessage({ data: data });
    } catch (_) {}
  };
  function call(method, args) {
    return new Promise(function (resolve, reject) {
      var id = 'bootstrap-' + (++serial), timer = setTimeout(function () { pending.delete(id); reject(new Error('手机资料读取超时')); }, 10000);
      pending.set(id, { resolve: resolve, reject: reject, timer: timer });
      window.AndroidBridge.postMessage(JSON.stringify({ id: id, method: method, args: args || {} }));
    });
  }
  var originalFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : input.url;
    var path; try { path = new URL(url, location.href).pathname; } catch (_) { return originalFetch(input, init); }
    if (path === '/api/local-settings') {
      var body = init && init.body ? JSON.parse(init.body) : null;
      return call(body ? 'localSettings.write' : 'localSettings.get', body).then(function (value) { return new Response(JSON.stringify(value), { status: 200, headers: { 'Content-Type': 'application/json' } }); }, function (error) { return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { 'Content-Type': 'application/json' } }); });
    }
    if (path === '/api/compass/status') return call('status').then(function (value) { return new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } }); });
    return originalFetch(input, init);
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') window.dispatchEvent(new Event('qinglan-native-pause')); });
})();
