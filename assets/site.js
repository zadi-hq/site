/* Homepage behaviour. The page reads correctly without any of this. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: coral over the hero, paper once the cream sheet reaches it. */
  var top = document.querySelector('.top');
  var hero = document.querySelector('.hero');
  var sheet = document.querySelector('.sheet');
  function paint() { top.classList.toggle('is-paper', sheet.getBoundingClientRect().top <= 72); }
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  paint();

  var menu = document.querySelector('.menu');
  function setMenu(open) {
    top.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', function () { setMenu(!top.classList.contains('is-open')); });
  document.getElementById('nav').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && top.classList.contains('is-open')) { setMenu(false); menu.focus(); }
  });

  /* Which card. The same rule as src/domain/optimizer.ts: rate times the unit
     value of the reward, so a mile counts for less than a dirham of cashback.
     The wallet is the app's demo wallet (src/features/demo/reseed.ts). */
  var UNIT = { cashback: 1, miles: 0.6 };
  var WALLET = [
    { id: 'enbd', bank: 'Emirates NBD', base: [1, 'miles'], dining: [5, 'miles'], travel: [3, 'miles'] },
    { id: 'adcb', bank: 'ADCB', base: [1, 'cashback'], groceries: [4, 'cashback'] },
    { id: 'fab', bank: 'First Abu Dhabi Bank', base: [0.5, 'cashback'], travel: [3, 'cashback'], dining: [2, 'cashback'] },
    { id: 'mash', bank: 'Mashreq', base: [1, 'cashback'], shopping: [3, 'cashback'] }
  ];
  var picker = document.getElementById('picker');
  var stack = picker.querySelector('.stack');
  var amount = document.getElementById('amt');
  var amountOut = document.getElementById('amt-out');
  var answer = document.getElementById('answer');
  var chips = Array.prototype.slice.call(picker.querySelectorAll('.chip'));
  var category = 'groceries';
  var bestId = 'adcb';
  var speak;

  function money(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function rateText(r) {
    if (r[1] === 'cashback') return r[0] + '% cashback';
    return r[0] + (r[0] === 1 ? ' mile' : ' miles') + ' per dirham';
  }

  function rank() {
    var spend = Number(amount.value);
    return WALLET.map(function (c) {
      var r = c[category] || c.base;
      return { id: c.id, bank: c.bank, rate: r, back: spend * r[0] * UNIT[r[1]] / 100 };
    }).sort(function (a, b) { return a.back - b.back; });
  }

  function draw() {
    var spend = Number(amount.value);
    var order = rank();
    order.forEach(function (c, i) {
      var el = stack.querySelector('[data-card=' + c.id + ']');
      var best = i === order.length - 1;
      el.style.setProperty('--p', i);
      el.classList.toggle('is-best', best);
      el.querySelectorAll('[data-back]').forEach(function (n) { n.textContent = money(c.back); });
      el.querySelector('[data-rate]').textContent = rateText(c.rate);
      if (best && c.id !== bestId) {
        bestId = c.id;
        if (!calm && el.animate) {
          /* The winner slides out of the stack and lands in front. */
          el.getAnimations().forEach(function (a) { if (a.id === 'pull') a.cancel(); });
          el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '9% -4%', rotate: '3deg', offset: .38 }, { translate: '0 0', rotate: '0deg' }],
            { id: 'pull', duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
    });
    var first = order[order.length - 1];
    var last = order[0];
    amountOut.textContent = spend.toLocaleString('en-US');
    amount.setAttribute('aria-valuetext', 'AED ' + spend.toLocaleString('en-US'));
    amount.style.setProperty('--fill', ((spend - amount.min) / (amount.max - amount.min) * 100) + '%');
    /* Wait for the slider to settle, so a screen reader hears one answer. */
    clearTimeout(speak);
    speak = setTimeout(function () {
      answer.textContent = first.bank + ' pays the most here: AED ' + money(first.back) + ' back on AED ' +
        spend.toLocaleString('en-US') + '. ' + last.bank + ' would pay AED ' + money(last.back) + '.';
    }, 160);
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      category = chip.dataset.cat;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      draw();
    });
  });
  amount.addEventListener('input', draw);
  draw();

  if (!calm) {
    /* One entrance: the stack opens from the logo's own spacing. */
    stack.classList.add('is-shut');
    var open = function () { stack.classList.remove('is-shut'); };
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(open, 180); }); });
    setTimeout(open, 1200); /* a background tab gets no animation frames */
  }

  /* Demo: 25 MB, so nothing loads until someone asks for it. Phones held
     upright get the vertical cut. */
  var player = document.getElementById('player');
  player.querySelector('.play').addEventListener('click', function (e) {
    e.preventDefault();
    var tall = matchMedia('(orientation: portrait) and (max-width: 700px)').matches;
    var v = document.createElement('video');
    v.controls = true;
    v.playsInline = true;
    v.poster = tall ? 'assets/walk-poster-v.jpg' : 'assets/walk-poster-wide.jpg';
    v.src = tall ? 'assets/zadi-walkthrough.mp4?v=20261004' : 'assets/zadi-walkthrough-wide.mp4?v=20261004';
    v.setAttribute('aria-label', 'Zadi walkthrough, 1 minute 52 seconds');
    player.classList.add('is-playing');
    if (tall) player.classList.add('is-tall');
    player.replaceChildren(v);
    v.focus();
    v.play();
  });
})();
