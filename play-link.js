// Google Play links with campaign tracking.
// The page passes its own utm_* parameters on to Google Play's install referrer, so the
// Instagram bio link (…/app/?utm_source=instagram&utm_medium=social&utm_campaign=bio)
// shows up as Instagram in Play Console. Visitors without parameters count as "website".
// On Android the button first opens the Play Store app directly (intent://, which also works
// inside Instagram's in-app browser) and falls back to the normal Play web page.
(function () {
  var PKG = 'com.tanukio.app';
  var q = new URLSearchParams(location.search);
  var clean = function (v, d) { return (v || d).replace(/[^\w.\-]/g, '').slice(0, 60) || d; };
  var source = clean(q.get('utm_source'), 'website');
  var medium = clean(q.get('utm_medium'), q.get('utm_source') ? 'social' : 'landing');
  var campaign = clean(q.get('utm_campaign'), document.documentElement.dataset.campaign || 'tanukio_web');
  var referrer = 'utm_source=' + source + '&utm_medium=' + medium + '&utm_campaign=' + campaign;
  var web = 'https://play.google.com/store/apps/details?id=' + PKG + '&referrer=' + encodeURIComponent(referrer);
  var intent = 'intent://details?id=' + PKG + '&referrer=' + encodeURIComponent(referrer) +
    '#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=' + encodeURIComponent(web) + ';end';
  var isAndroid = /Android/i.test(navigator.userAgent);

  document.querySelectorAll('a.js-play').forEach(function (a) {
    a.href = web;
    a.rel = 'noopener';
    if (!isAndroid) return;
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var left = false;
      var onHide = function () { if (document.hidden) left = true; };
      document.addEventListener('visibilitychange', onHide);
      location.href = intent;
      setTimeout(function () {
        document.removeEventListener('visibilitychange', onHide);
        if (!left && !document.hidden) location.href = web;
      }, 1500);
    });
  });

  // Small install bar on phones once the first Play button has scrolled away.
  var bar = document.getElementById('sticky-cta');
  var first = document.querySelector('.hero .play-button');
  if (bar && first && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var hidden = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
      bar.classList.toggle('show', hidden);
      bar.setAttribute('aria-hidden', hidden ? 'false' : 'true');
      var link = bar.querySelector('a');
      if (link) link.tabIndex = hidden ? 0 : -1;
    }).observe(first);
  }
})();

// Remember a language picked in the footer, so /app/ stops redirecting to the phone's language.
document.querySelectorAll('.lang-switch a[data-lang]').forEach(function (a) {
  a.addEventListener('click', function () {
    try { localStorage.setItem('tanukio_lang', a.getAttribute('data-lang')); } catch (e) {}
    a.href = a.href.split('?')[0].split('#')[0] + location.search;
  });
});
