// On iPhone and iPad the app can't be installed (Android only for now).
// Instead of the Google Play buttons, visitors see "I want Tanukio on iPhone".
// A tap is counted as the anonymous event ios_interest (see stats.js). No email, no ID.
(function () {
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var T = {
    en: ['Android only for now', 'I want it on iPhone', 'Want it on iPhone?', 'Thanks! Your vote counts.'],
    sk: ['Zatiaľ len pre Android', 'Chcem ho na iPhone', 'Chceš ho na iPhone?', 'Ďakujeme! Tvoj hlas sa ráta.'],
    cs: ['Zatím jen pro Android', 'Chci ho na iPhone', 'Chceš ho na iPhone?', 'Díky! Tvůj hlas se počítá.'],
    de: ['Vorerst nur für Android', 'Ich will es auf dem iPhone', 'Auf dem iPhone?', 'Danke! Deine Stimme zählt.'],
    es: ['De momento solo Android', 'Lo quiero en iPhone', '¿Lo quieres en iPhone?', '¡Gracias! Tu voto cuenta.'],
    fr: ['Android uniquement pour l’instant', 'Je le veux sur iPhone', 'Sur iPhone ?', 'Merci ! Votre vote compte.'],
    hu: ['Egyelőre csak Androidra', 'iPhone-on is kérem', 'iPhone-ra kéne?', 'Köszönjük! Számít a szavazatod.'],
    it: ['Per ora solo Android', 'Lo voglio su iPhone', 'Lo vuoi su iPhone?', 'Grazie! Il tuo voto conta.'],
    pl: ['Na razie tylko Android', 'Chcę na iPhone’a', 'Chcesz na iPhone’a?', 'Dzięki! Twój głos się liczy.'],
    tr: ['Şimdilik yalnızca Android', 'iPhone’da istiyorum', 'iPhone’da ister misin?', 'Teşekkürler! Oyun sayıldı.']
  };
  var t = T[(document.documentElement.lang || 'en').slice(0, 2)] || T.en;
  var voted = false;
  var links = document.querySelectorAll('a.js-play');

  var thank = function () {
    links.forEach(function (a) {
      var b = a.querySelector('b');
      if (b) { b.textContent = t[3]; var s = a.querySelector('small'); if (s) s.textContent = t[0]; }
      else a.textContent = a.closest('.sticky-cta') ? t[3] : t[3].split(/[!！]/)[0] + '!';
      a.setAttribute('aria-disabled', 'true');
      a.style.pointerEvents = 'none';
    });
  };

  links.forEach(function (a) {
    a.classList.remove('js-play');
    a.classList.add('js-ios');
    a.href = '#';
    a.removeAttribute('target');
    var svg = a.querySelector('svg');
    if (svg) svg.style.display = 'none';
    var small = a.querySelector('small'), b = a.querySelector('b');
    if (b) { if (small) small.textContent = t[0]; b.textContent = t[1]; }
    else a.textContent = a.closest('.sticky-cta') ? t[1] : t[2];
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (voted) return;
      voted = true;
      if (window.tanukioTrack) window.tanukioTrack('ios_interest');
      thank();
    });
  });
  var sticky = document.querySelector('#sticky-cta span');
  if (sticky && sticky.lastChild && sticky.lastChild.nodeType === 3) sticky.lastChild.textContent = ' ' + t[0];
})();
