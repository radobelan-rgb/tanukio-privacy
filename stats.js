// Counts page views, taps on the Google Play button and iPhone votes (ios.js) for tanukio.app/api/stats.
// Sends only the campaign tags from the link (utm_*), the page language, the event type and,
// for page views, the domain of the referring site (not the full address).
// The device type is worked out on the server from the browser's user agent. No cookies, no IDs.
(function () {
  if (location.hostname !== 'tanukio.app' || navigator.webdriver) return;
  // Owner's own visits: a browser that has opened the private stats page is not counted.
  try { if (localStorage.getItem('tanukioStatsKey')) return; } catch (e) {}
  // Only the domain of the page the visitor came from (e.g. instagram.com), never the full address.
  var ref = '';
  try {
    var h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
    if (h && h !== location.hostname) ref = h;
  } catch (e) {}
  var q = new URLSearchParams(location.search);
  var lang = document.documentElement.lang || '';
  var send = function (event) {
    var body = JSON.stringify({
      event: event,
      source: q.get('utm_source') || '',
      medium: q.get('utm_medium') || '',
      campaign: q.get('utm_campaign') || '',
      lang: lang,
      ref: event === 'view' ? ref : ''
    });
    var blob = new Blob([body], { type: 'application/json' });
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', blob))) {
      fetch('/api/e', { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'application/json' } });
    }
  };
  window.tanukioTrack = send;
  send('view');
  document.querySelectorAll('a.js-play').forEach(function (a) {
    // Capture phase, so it runs before play-link.js sends the visitor to the Play Store.
    a.addEventListener('click', function () { send('play_click'); }, true);
  });
})();
