/* ==========================================================================
   Vegas Magic Squad
   ========================================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------ *
   * 1. The bulb chase.
   *    Bulbs are real elements so the light actually travels the rail,
   *    the way a marquee chase does, instead of a gradient sliding under
   *    a mask.
   *
   *    This used to drive two things: the hero's four-sided bulb frame and
   *    the footer strip. The hero frame has been removed, so only the strip
   *    is left — the clockwise ring-ordering that walked one pulse around
   *    the hero border went with it.
   * ------------------------------------------------------------------ */
  var CYCLE = 2.6;         // seconds, matches the `chase` keyframes
  var SPACING = 30;        // preferred px between bulb centres

  // The count is derived from the real bulb and gap sizes so a run always fits
  // its rail. A hardcoded spacing overruns the rail as soon as the bulb grows.
  function fill(el, px) {
    var cs = getComputedStyle(el);
    var gap = parseFloat(cs.columnGap || cs.gap) || 12;
    var probe = el.firstElementChild;
    var size = probe ? probe.getBoundingClientRect().width : 0;
    if (!size) size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bulb-size')) || 9;

    var maxFit = Math.floor((px + gap) / (size + gap));
    var n = Math.max(3, Math.min(Math.round(px / SPACING), maxFit));
    if (el.childElementCount === n) return;
    el.textContent = '';
    var frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) {
      var b = document.createElement('span');
      b.className = 'bulb';
      frag.appendChild(b);
    }
    el.appendChild(frag);
  }

  function lay() {
    document.querySelectorAll('.bulbs').forEach(function (el) {
      var r = el.getBoundingClientRect();
      var edge = el.getAttribute('data-edge');
      // Kept general rather than hardcoded to the strip: a vertical rail is
      // measured on its height, and one may well come back.
      var vertical = edge === 'left' || edge === 'right' || edge === 'diag';
      fill(el, vertical ? r.height : r.width);
    });

    // Stagger each bulb so one pulse travels the rail instead of the whole
    // run blinking at once.
    document.querySelectorAll('.bulbs--strip').forEach(function (host) {
      var kids = host.children;
      for (var i = 0; i < kids.length; i++) {
        kids[i].style.setProperty('--d', (i / kids.length * CYCLE).toFixed(3) + 's');
      }
    });
  }

  lay();
  var relayTimer;
  window.addEventListener('resize', function () {
    clearTimeout(relayTimer);
    relayTimer = setTimeout(lay, 180);
  });

  /* ------------------------------------------------------------------ *
   * 2. Section rules ignite with the same filament grammar.
   * ------------------------------------------------------------------ */
  var ignitable = document.querySelectorAll('.clients__panel');
  if ('IntersectionObserver' in window && !reduced.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('ignite', 'is-lit');
        io.unobserve(e.target);
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
    ignitable.forEach(function (el) { el.classList.add('ignite'); io.observe(el); });
  } else {
    ignitable.forEach(function (el) { el.classList.add('ignite', 'is-lit'); });
  }

  /* ------------------------------------------------------------------ *
   * 3. Nav
   * ------------------------------------------------------------------ */
  /* Guarded because this file is shared with squad.html, which has no burger.
     Without the guard the whole IIFE throws here and every module below it —
     the lightbox, the form, the year — silently never runs. */
  var toggle = document.getElementById('navtoggle');
  var links = document.getElementById('navlinks');

  if (toggle && links) {
    (function nav() {
      function closeNav() {
        links.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      }

      toggle.addEventListener('click', function () {
        var open = links.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      links.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') closeNav();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && links.classList.contains('is-open')) {
          closeNav();
          toggle.focus();
        }
      });
    })();
  }

  /* ------------------------------------------------------------------ *
   * 3a. Nav dropdowns (Services > Conjuring & Cocktails).
   *     Hover opens them for a mouse in CSS; the caret button is the
   *     disclosure for keyboard and touch. It closes on Escape (focus
   *     back to the caret), on a click outside, and when focus leaves.
   *     In the burger menu the caret is hidden and the item shows inline.
   * ------------------------------------------------------------------ */
  Array.prototype.forEach.call(document.querySelectorAll('.nav__sub'), function (sub) {
    var btn = sub.querySelector('.nav__caret');
    if (!btn) return;
    function set(open) {
      sub.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    }
    btn.addEventListener('click', function () { set(!sub.classList.contains('is-open')); });
    sub.addEventListener('focusout', function (e) {
      if (!sub.contains(e.relatedTarget)) set(false);
    });
    document.addEventListener('click', function (e) {
      if (!sub.contains(e.target)) set(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sub.classList.contains('is-open')) { set(false); btn.focus(); }
    });
  });

  /* ------------------------------------------------------------------ *
   * 3b. Hero title: the logo's entrance, once, on load. ~2.4s.
   *     Designed and proofed as a HyperFrames composition in logo-intro/;
   *     markEntrance() is the same function as there, so a change made in
   *     the prototype is a copy-paste here. The logo resolves out of a soft
   *     blur, a glow blooms behind it, one gold light sweep crosses it, a
   *     glint lands on the star's tip, and the glow settles to its resting
   *     warmth. sine / expo only, nothing snappy.
   * ------------------------------------------------------------------ */
  function markEntrance(mark, tlVars) {
    var q = function (s) { return mark.querySelector(s); };
    var img = q('.mark__img'), bloom = q('.mark__bloom'), band = q('.mark__band'), glint = q('.mark__glint');
    // the logo's resting drop-shadows ride along, or the blur would replace them
    var SHADOW = ' drop-shadow(0 2px 0 rgba(42,32,8,.55)) drop-shadow(0 14px 40px rgba(0,0,0,.55))';
    var tl = gsap.timeline(tlVars);
    tl.set(img, { opacity: 0, scale: 0.94, filter: 'blur(16px)' + SHADOW }, 0)
      .set(bloom, { opacity: 0 }, 0)
      .set(band, { x: 0, xPercent: -120, skewX: -14 }, 0)
      .set(glint, { x: 0, y: 0, xPercent: -50, yPercent: -50, scale: 0, rotation: -40, opacity: 0 }, 0)
      .to(img, { opacity: 1, duration: 0.9, ease: 'sine.out' }, 0.1)
      .to(img, { scale: 1, filter: 'blur(0px)' + SHADOW, duration: 1.25, ease: 'expo.out' }, 0.1)
      .to(bloom, { opacity: 0.75, duration: 0.8, ease: 'sine.out' }, 0.35)
      .to(band, { xPercent: 340, duration: 0.95, ease: 'sine.inOut' }, 0.95)
      .to(glint, { scale: 1, rotation: 45, opacity: 1, duration: 0.4, ease: 'sine.out' }, 1.55)
      .to(glint, { scale: 0.35, rotation: 90, opacity: 0, duration: 0.5, ease: 'sine.in' }, 1.95)
      .to(bloom, { opacity: 0.2, duration: 1.1, ease: 'sine.inOut' }, 1.2);
    return tl;
  }

  (function logoEntrance() {
    var mark = document.querySelector('#hero-name .mark');
    if (!mark) return;
    var img = mark.querySelector('.mark__img');
    // Reduced motion: styles.css already stands the logo lit, with no fade.
    // No GSAP: leave the CSS fallback fade to bring it in.
    if (reduced.matches || typeof window.gsap === 'undefined') return;

    img.style.animation = 'none';          // the timeline owns the reveal now
    markEntrance(mark, {
      onComplete: function () {
        // drop the transforms and the blur filter so nothing stays composited
        gsap.set(img, { clearProps: 'transform,filter,opacity' });
      }
    });
  })();

  /* ------------------------------------------------------------------ *
   * 3c. Hero film: the looping background video.
   *
   *     The <video> picks its own file per breakpoint through <source
   *     media>. What it cannot pick is its poster, so that is set here.
   *     Reduced motion gets no film at all - the element is removed and
   *     the poster picture underneath stands (styles.css hides it too,
   *     for when this never runs). Off screen it pauses, so a visitor
   *     reading the reviews is not decoding a 1080p loop above them.
   * ------------------------------------------------------------------ */
  (function heroFilm() {
    var film = document.querySelector('.hero__vid');
    if (!film) return;

    var narrow = window.matchMedia('(max-width: 768px)');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    function still() {
      film.pause();
      film.remove();
    }
    if (calm.matches) { still(); return; }
    if (calm.addEventListener) {
      calm.addEventListener('change', function (e) { if (e.matches) still(); });
    }

    function poster() {
      film.poster = narrow.matches ? 'images/site/hero-poster-mobile.jpg' : 'images/site/hero-poster-desktop.jpg';
    }
    poster();
    if (narrow.addEventListener) narrow.addEventListener('change', poster);

    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!film.isConnected) return;
        if (entry.isIntersecting) {
          var p = film.play();
          // autoplay can be refused (data saver, some browsers); the poster stands
          if (p && p.catch) p.catch(function () {});
        } else {
          film.pause();
        }
      });
    }, { threshold: 0.05 }).observe(film);
  })();

  /* ------------------------------------------------------------------ *
   * 3d. Conjuring & Cocktails slideshow : slides 1 to 6, on a loop.
   *
   *     Slide 1 is in the HTML with .is-on, so it is what shows without
   *     JS. The rest sit in data-src and load once the page has. Each
   *     step moves .is-on to the next slide and leaves .is-off on the one
   *     before, so the new slide fades in over it (styles.css). A slide
   *     that has not loaded yet is waited for rather than shown blank.
   *     Reduced motion: slide 1 stands and nothing else downloads. The
   *     timer stops off screen and in a background tab.
   * ------------------------------------------------------------------ */
  (function ccShow() {
    var show = document.querySelector('.ccshow');
    if (!show) return;
    var slides = Array.prototype.slice.call(show.querySelectorAll('.ccshow__slide'));
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (slides.length < 2 || calm.matches) return;

    var HOLD = 6000, FADE = 1800;   // keep FADE in step with styles.css
    var at = 0, timer = null, onScreen = true, first = true;

    function load(img) {
      if (img.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
    }
    function ready(img) { return img.complete && img.naturalWidth > 0; }
    function loadAll() { slides.forEach(load); }
    if (document.readyState === 'complete') loadAll();
    else window.addEventListener('load', loadAll);

    function step() {
      timer = null;
      var next = slides[(at + 1) % slides.length];
      if (!ready(next)) { load(next); timer = setTimeout(step, 500); return; }
      slides.forEach(function (s) { s.classList.remove('is-off'); });
      slides[at].classList.remove('is-on');
      slides[at].classList.add('is-off');
      next.classList.add('is-on');
      at = (at + 1) % slides.length;
      run();
    }
    function run() {
      if (timer || !onScreen || document.hidden || calm.matches) return;
      // slide 1 is already up when the page opens; later slides spend FADE
      // arriving, so they get it on top of their hold
      timer = setTimeout(step, first ? HOLD : HOLD + FADE);
      first = false;
    }
    function halt() { clearTimeout(timer); timer = null; }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) halt(); else run();
    });
    if (calm.addEventListener) {
      calm.addEventListener('change', function (e) { if (e.matches) halt(); else run(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen) run(); else halt();
      }, { threshold: 0.05 }).observe(show);
    }
    run();
  })();

  /* The experience section's photos wipe in once, the first time it comes
     into view (styles.css, .ccexp.is-armed). Armed here rather than in the
     markup, so with no observer or with reduced motion nothing is ever
     hidden. Already in view when the page opens (a reload part-way down):
     shown at once, with no wipe. */
  (function ccExp() {
    var sec = document.querySelector('.ccexp');
    if (!sec || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r = sec.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    sec.classList.add('is-armed');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      sec.classList.add('is-in');
      io.disconnect();
    }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    io.observe(sec);
  })();

  /* The "Ideal for" cards (styles.css, .ccdeck). The row scrolls by itself
     (swipe, trackpad, Shift+wheel, arrow keys once focused); these buttons
     step it one card at a time and dim at either end. The step is measured
     from a real card each press, so it holds at every breakpoint. */
  (function ccDeck() {
    var deck = document.querySelector('.ccdeck');
    if (!deck) return;
    var track = deck.querySelector('.ccdeck__track');
    var prev = deck.querySelector('.ccdeck__arrow--prev');
    var next = deck.querySelector('.ccdeck__arrow--next');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var queued = false;

    function stepPx() {
      var card = track.querySelector('.ccdeck__card');
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    }
    function sync() {
      queued = false;
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.setAttribute('aria-disabled', track.scrollLeft <= 2 ? 'true' : 'false');
      next.setAttribute('aria-disabled', track.scrollLeft >= max ? 'true' : 'false');
    }
    function soon() { if (!queued) { queued = true; requestAnimationFrame(sync); } }
    function go(dir, btn) {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      track.scrollBy({ left: dir * stepPx(), behavior: calm.matches ? 'auto' : 'smooth' });
    }

    prev.addEventListener('click', function () { go(-1, prev); });
    next.addEventListener('click', function () { go(1, next); });
    track.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    window.addEventListener('load', sync);
    sync();
  })();

  /* ------------------------------------------------------------------ *
   * 4. Showreel rail : swipeable on phones, drifting left on its own.
   *
   *    The swipe is the browser's — the rail is a native overflow-x
   *    container (styles.css, @media max-width:720px), so momentum, the
   *    rubber-band at the ends and the snap all come for free and behave
   *    the way every other scroller on the device behaves.
   *
   *    The autoplay is layered on top by tweening scrollLeft rather than
   *    translating a track. That is the whole trick: a transform would move
   *    the cards away from their own hit areas, and a finger landing mid
   *    animation would be fighting it. Writing scroll position instead means
   *    the finger always wins — it simply takes the scroller over.
   *
   *    The loop is seamless because the three cards are cloned once. When a
   *    glide lands on the first clone the rail jumps back by exactly one set
   *    width, which is the identical pixel picture, so the leftward travel
   *    never visibly rewinds.
   * ------------------------------------------------------------------ */
  (function showreelRail() {
    var rail = document.querySelector('.reelgrid');
    if (!rail) return;

    var phone = window.matchMedia('(max-width: 720px)');
    var DWELL = 2600;   // ms a card holds still before the next glide
    var GLIDE = 780;    // ms of travel
    var QUIET = 3600;   // ms of no touching before autoplay picks up again

    var originals = Array.prototype.slice.call(rail.children);
    if (originals.length < 2) return;

    var clones = [];
    var cards = originals;
    var index = 0;
    var dwellTimer = null, quietTimer = null, frame = null;
    var gliding = false, running = false, onScreen = true;

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    // Distance from a card to its own clone: one whole set, gaps included.
    // Measured rather than computed, so changing the gap in CSS needs no edit here.
    function stride() {
      return clones.length ? clones[0].offsetLeft - originals[0].offsetLeft : 0;
    }

    // Exact, and free of any assumption about which ancestor is positioned.
    function offsetOf(card) {
      return rail.scrollLeft +
        (card.getBoundingClientRect().left - rail.getBoundingClientRect().left);
    }

    // Snap has to come off for an instant scrollLeft write too: with mandatory
    // snap live, the assignment is re-resolved and the seam becomes visible.
    function jumpTo(px) {
      rail.classList.add('is-gliding');
      rail.scrollLeft = px;
      void rail.offsetWidth;            // commit before snapping returns
      rail.classList.remove('is-gliding');
    }

    function build() {
      if (clones.length) return;
      var frag = document.createDocumentFragment();
      originals.forEach(function (card) {
        var copy = card.cloneNode(true);
        // Without this a screen reader announces every card twice and each
        // duplicate link lands in the tab order.
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('tabindex', '-1');
        copy.removeAttribute('aria-label');
        copy.setAttribute('data-clone', '');
        clones.push(copy);
        frag.appendChild(copy);
      });
      rail.appendChild(frag);
      cards = originals.concat(clones);
    }

    function teardown() {
      stop();
      clones.forEach(function (c) { c.remove(); });
      clones = [];
      cards = originals;
      index = 0;
      rail.scrollLeft = 0;
    }

    // Re-read where the rail actually sits, since a swipe can leave it
    // anywhere, and normalise back out of the clone half if it ended up there.
    function sync() {
      var best = 0, bestGap = Infinity;
      cards.forEach(function (card, i) {
        var gap = Math.abs(offsetOf(card) - rail.scrollLeft);
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      index = best;
      var set = stride();
      while (index >= originals.length && set > 0) {
        index -= originals.length;
        jumpTo(rail.scrollLeft - set);
      }
    }

    function glide() {
      if (!running || gliding || !onScreen) return;

      var next = cards[index + 1];
      if (!next) { sync(); schedule(); return; }

      var from = rail.scrollLeft;
      var to = offsetOf(next);
      var max = rail.scrollWidth - rail.clientWidth;
      if (to > max) to = max;
      var span = to - from;
      if (span <= 1) { sync(); schedule(); return; }

      var t0 = performance.now();
      gliding = true;
      rail.classList.add('is-gliding');

      (function step(now) {
        var t = Math.min((now - t0) / GLIDE, 1);
        rail.scrollLeft = from + span * easeInOutCubic(t);
        if (t < 1) { frame = requestAnimationFrame(step); return; }

        frame = null;
        index += 1;
        // Landed on the clone set, so rewind by one set width. Identical
        // pixels, which is what keeps the leftward drift continuous.
        var set = stride();
        if (index >= originals.length && set > 0) {
          index -= originals.length;
          rail.scrollLeft = rail.scrollLeft - set;
        }
        void rail.offsetWidth;
        rail.classList.remove('is-gliding');
        gliding = false;
        schedule();
      })(t0);
    }

    function schedule() {
      clearTimeout(dwellTimer);
      if (!running) return;
      dwellTimer = setTimeout(glide, DWELL);
    }

    function start() {
      if (running || reduced.matches || !phone.matches) return;
      build();
      running = true;
      sync();
      schedule();
    }

    function stop() {
      running = false;
      clearTimeout(dwellTimer);
      clearTimeout(quietTimer);
      if (frame) { cancelAnimationFrame(frame); frame = null; }
      if (gliding) {
        gliding = false;
        rail.classList.remove('is-gliding');
      }
    }

    // A hand on the rail outranks the autoplay every time. It only picks up
    // again once the rail has been left alone long enough to be sure.
    function handOver() {
      stop();
      clearTimeout(quietTimer);
      quietTimer = setTimeout(function () {
        if (!phone.matches || reduced.matches) return;
        running = true;
        sync();
        schedule();
      }, QUIET);
    }

    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(function (evt) {
      rail.addEventListener(evt, handOver, { passive: true });
    });
    rail.addEventListener('scroll', function () {
      if (gliding) return;              // our own frames, not a finger
      handOver();
    }, { passive: true });

    // Nothing animates off-screen or in a backgrounded tab.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen) { if (running) schedule(); }
        else clearTimeout(dwellTimer);
      }, { threshold: 0.3 }).observe(rail);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearTimeout(dwellTimer);
      else if (running) schedule();
    });

    function evaluate() {
      if (phone.matches && !reduced.matches) start();
      else teardown();
    }

    // addEventListener is the modern spelling of a matchMedia listener,
    // addListener the one older Safari still needs.
    function watch(mq, fn) {
      if (mq.addEventListener) mq.addEventListener('change', fn);
      else if (mq.addListener) mq.addListener(fn);
    }
    watch(phone, evaluate);
    watch(reduced, evaluate);

    var reelResize;
    window.addEventListener('resize', function () {
      clearTimeout(reelResize);
      reelResize = setTimeout(function () { if (running) sync(); }, 200);
    });

    evaluate();
  })();

  /* ------------------------------------------------------------------ *
   * 4b. Reviews: show three, reveal the rest a row at a time.
   *
   *     This is all that is left of what used to be the drift-rail engine —
   *     a ~230 line factory that turned a container into a self-scrolling,
   *     draggable, cloned carousel. It drove the testimonials and, below
   *     720px, the line-up. Both are plain wrapping grids now, so the whole
   *     factory went with them rather than sitting here unreferenced.
   *
   *     The collapse is applied here rather than in the markup on purpose.
   *     The HTML ships every review visible, so no-JS readers and crawlers
   *     get the lot; this hides the extras and reveals the button only once
   *     it is certain the button will work.
   *
   *     A press reveals one row, not the whole list, and a row is however
   *     many columns the grid is actually showing — 3, 2 or 1, read from the
   *     same breakpoints the stylesheet uses. Revealing a fixed 3 into a
   *     two-column grid leaves a half-empty row on every press.
   * ------------------------------------------------------------------ */
  (function moreReviews() {
    var list = document.getElementById('quotelist');
    var btn = document.getElementById('quotes-more');
    if (!list || !btn) return;

    var cards = [].slice.call(list.querySelectorAll('.quote'));
    var INITIAL = 3;
    // Nothing to collapse. Leave the button hidden rather than offering to
    // expand nothing — it carries the hidden attribute in the markup.
    if (cards.length <= INITIAL) return;

    var label = btn.querySelector('[data-more-label]');
    var MORE = 'Show more reviews';
    var LESS = 'Show fewer reviews';
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var shown = INITIAL;

    /* The stylesheet's own breakpoints, not a guess at them. If those move,
       these move with them or the batch stops matching the row. */
    function columns() {
      if (!window.matchMedia) return 3;
      if (window.matchMedia('(max-width: 620px)').matches) return 1;
      if (window.matchMedia('(max-width: 900px)').matches) return 2;
      return 3;
    }

    function paint() {
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.toggle('is-hidden', i >= shown);
      }
      var all = shown >= cards.length;
      btn.setAttribute('aria-expanded', shown > INITIAL ? 'true' : 'false');
      if (label) label.textContent = all ? LESS : MORE;
    }

    /* Fade and rise, once, on the cards this press uncovered. Class-driven so
       the transition retargets if someone presses again mid-reveal; the
       reduced-motion branch is in the stylesheet, which neutralises both
       classes rather than having two code paths here. */
    function reveal(from, to) {
      var batch = cards.slice(from, to);
      batch.forEach(function (c) { c.classList.add('is-entering'); });
      paint();
      void list.offsetHeight;                       // commit the start state
      batch.forEach(function (c) {
        c.classList.add('is-enter-done');
        c.classList.remove('is-entering');
        var done = function (e) {
          if (e.target !== c || e.propertyName !== 'opacity') return;
          c.classList.remove('is-enter-done');
          c.removeEventListener('transitionend', done);
        };
        c.addEventListener('transitionend', done);
      });
    }

    paint();
    btn.hidden = false;

    btn.addEventListener('click', function () {
      if (shown >= cards.length) {
        /* Collapsing pulls the ground out from under the reader — the cards
           they were looking at are gone and the page is suddenly shorter.
           Put the section heading back in front of them. */
        shown = INITIAL;
        paint();
        document.dispatchEvent(new CustomEvent('quotes:revealed'));
        var sec = document.getElementById('quotes');
        if (sec) {
          sec.scrollIntoView({
            block: 'start',
            behavior: calm && calm.matches ? 'auto' : 'smooth'
          });
        }
        return;
      }
      var from = shown;
      shown = Math.min(cards.length, shown + columns());
      reveal(from, shown);
      document.dispatchEvent(new CustomEvent('quotes:revealed'));
    });
  })();

  /* ------------------------------------------------------------------ *
   * 4b-ii. Reviews: fill each card with as much text as its row allows.
   *
   *     This replaced a flat 236-character clamp. A fixed clamp cannot know
   *     how tall its row is going to be, and the row is set by whichever card
   *     holds a photograph - so the text-only cards beside it were cut off at
   *     236 characters and then stretched to match, which left a hundred
   *     pixels of empty panel between the last word and the author's name.
   *
   *     So the count is measured rather than guessed. The body is flex:1, so
   *     it is already stretched to exactly the space between the stars and
   *     the footer: its own clientHeight IS the space available, and the row
   *     grouping is something align-items:stretch has already done. Divide by
   *     the line height, clamp to that many lines, and the text reaches the
   *     bottom of every card.
   *
   *     The FULL text ships in the markup and is only ever clipped by CSS, so
   *     a reader without JavaScript, and a crawler, still get every word -
   *     and so does anyone who presses "more", since nothing was removed.
   * ------------------------------------------------------------------ */
  (function fitReviews() {
    var grid = document.getElementById('quotelist');
    if (!grid) return;
    var cards = [].slice.call(grid.querySelectorAll('.quote'));
    if (!cards.length) return;

    /* The baseline every card is measured from, and the plain preview length
       on mobile where there is no row to fill. Low enough that a text card at
       baseline is shorter than a card carrying a photograph, which is what
       makes the photograph set the row height in pass 1. */
    var BASE = 6;
    var MIN = 3;

    var recs = [];
    cards.forEach(function (card) {
      var body = card.querySelector('.quote__body');
      if (!body) return;

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quote__more';
      btn.hidden = true;
      btn.textContent = 'more';
      // the visible word is "more"; on its own that is meaningless out of context
      btn.setAttribute('aria-label', 'Read the rest of this review');
      btn.setAttribute('aria-expanded', 'false');
      body.insertAdjacentElement('afterend', btn);

      /* A card with a photograph is never fitted and never clamped. It is the
         card that SETS its row's height - the photograph is the tall thing -
         so clamping it to fit the row it is itself creating just cuts a short
         review in half for no gain. The text-only cards fill up to it. */
      var rec = {
        body: body, btn: btn, card: card, open: false, lines: BASE,
        photo: !!card.querySelector('.quote__shot')
      };
      recs.push(rec);

      btn.addEventListener('click', function () {
        rec.open = !rec.open;
        btn.textContent = rec.open ? 'less' : 'more';
        btn.setAttribute('aria-expanded', rec.open ? 'true' : 'false');
        btn.setAttribute('aria-label', rec.open
          ? 'Collapse this review' : 'Read the rest of this review');
        apply(rec);
        /* This card just changed its row's height. Refit the rest of the row
           so they fill the new space instead of growing a gap - which is the
           same bug one card deep. Focus stays put: the control is still here
           and still the thing that undoes what was just done. */
        fit();
      });
    });
    if (!recs.length) return;

    function lineHeight(body) {
      var ref = body.querySelector('p') || body;
      var cs = getComputedStyle(ref);
      var lh = parseFloat(cs.lineHeight);
      if (!lh || isNaN(lh)) lh = parseFloat(cs.fontSize) * 1.75;
      return lh;
    }

    /* line-clamp counts line boxes and knows nothing about the margin between
       paragraphs, so that margin has to come out of the budget by hand. */
    function gaps(body) {
      var ps = body.querySelectorAll('p');
      if (ps.length < 2) return 0;
      return (parseFloat(getComputedStyle(ps[1]).marginTop) || 0) * (ps.length - 1);
    }

    /* Clamp, but leave the box stretched: pass 2 reads its height as the
       budget, so it must not be pinned before the budget is known. */
    function apply(rec) {
      rec.body.style.maxHeight = '';
      if (free(rec)) {
        rec.body.classList.remove('is-clamped');
        rec.body.style.removeProperty('--lines');
        return;
      }
      rec.body.classList.add('is-clamped');
      rec.body.style.setProperty('--lines', String(rec.lines));
    }

    /* Then pin it. Collapsing the box to its clamped content for one frame is
       the only honest way to learn that height - it accounts for the ellipsis
       and for whichever paragraph margins actually survived the cut, neither
       of which arithmetic on the line count can know. */
    function lock(rec) {
      if (free(rec)) { rec.body.style.maxHeight = ''; return; }
      rec.body.style.maxHeight = '';
      rec.body.classList.add('is-measuring');
      var h = rec.body.offsetHeight;
      rec.body.classList.remove('is-measuring');
      rec.body.style.maxHeight = h + 'px';
    }

    function cut(rec) { return rec.body.scrollHeight > rec.body.clientHeight + 1; }

    // expanded by the reader, or carrying a photograph: either way, not clamped
    function free(rec) { return rec.open || rec.photo; }

    function stacked() {
      return !!(window.matchMedia && window.matchMedia('(max-width: 620px)').matches);
    }

    /* Every phase below reads the whole row before it writes to any of it.
       Reading one card's budget and immediately clamping it changes that
       card's height, which changes its row's height, which changes the budget
       of the card read next - the first version did exactly that and handed
       the last card in each row a count meant for a taller row. */
    function budgets(vis) {
      return vis.map(function (r) {
        return free(r) ? 0 : r.body.clientHeight - gaps(r.body);
      });
    }
    function clampTo(vis, b) {
      vis.forEach(function (r, i) {
        if (free(r)) return;
        var n = Math.floor(b[i] / lineHeight(r.body));
        r.lines = (!isFinite(n) || n < MIN) ? MIN : n;
        apply(r);
      });
    }

    function fit() {
      var vis = recs.filter(function (r) { return r.card.offsetParent !== null; });
      if (!vis.length) return;

      // 1. everyone to the baseline, controls out, so the row height is set by
      //    the photograph rather than by whichever review ran longest.
      vis.forEach(function (r) {
        if (!free(r)) r.lines = BASE;
        apply(r);
        r.btn.hidden = true;
      });
      void grid.offsetHeight;

      /* One card per row: there is no neighbour to line up with, so fitting
         would only ever shrink a card to match itself. Plain preview. */
      if (!stacked()) {
        // 2. the stretched body is the budget. Fill it.
        clampTo(vis, budgets(vis));
        void grid.offsetHeight;
      }

      // 3. pin each box to its clamped height, THEN ask whether anything was
      //    lost. Asking before the pin compares the text against a box that is
      //    taller than the clamp, which says "nothing was cut" about a card
      //    whose last two lines are about to be clipped away.
      vis.forEach(lock);
      void grid.offsetHeight;
      vis.forEach(function (r) {
        r.btn.hidden = r.open ? false : (r.photo ? true : !cut(r));
      });
      void grid.offsetHeight;

      if (stacked()) return;

      /* 4. The controls that just appeared take their own height out of the
         budget, so the cards that have one are measured again without it. A
         card with no control keeps the same budget and the same count, so the
         verdict above still holds and nothing can end up silently cut. */
      vis.forEach(function (r) { if (!free(r)) apply(r); });
      void grid.offsetHeight;
      clampTo(vis, budgets(vis));
      void grid.offsetHeight;
      vis.forEach(lock);
    }

    function soon() { requestAnimationFrame(fit); }

    /* Measure on the real fonts. Josefin and Montserrat land after first
       paint, and a line height measured against the fallback is a line height
       measured against the wrong face - every count would be off, visibly,
       and then jump when the swap happened. */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    else soon();
    window.addEventListener('load', soon);

    var t;
    function later() { clearTimeout(t); t = setTimeout(soon, 150); }
    window.addEventListener('resize', later);

    // a lazily-loaded photograph changes its row's height when it arrives
    Array.prototype.forEach.call(grid.querySelectorAll('.quote__shot img'), function (img) {
      if (!img.complete) img.addEventListener('load', later);
    });

    // and the button above reveals cards that have never been measured
    document.addEventListener('quotes:revealed', soon);
  })();

  /* ------------------------------------------------------------------ *
   * 4b-iii. Gallery: hold the tenth photograph back on desktop.
   *
   *     Ten tiles in a three-column grid leaves one image alone on a fourth
   *     row. Below 900px the grid is one or two columns, ten divides cleanly,
   *     and the CSS switches both the clipping and this button off - so the
   *     control is only ever offered where it does something.
   *
   *     Same contract as the reviews: the markup ships complete and is
   *     clipped here, never the other way round.
   * ------------------------------------------------------------------ */
  (function moreShots() {
    var grid = document.getElementById('shotgrid');
    var btn = document.getElementById('shots-more');
    if (!grid || !btn) return;
    if (!grid.querySelectorAll('.shot--extra').length) return;

    function set(open) {
      grid.classList.toggle('is-clipped', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'See less' : 'See more';
    }

    set(false);
    btn.hidden = false;

    btn.addEventListener('click', function () {
      set(btn.getAttribute('aria-expanded') !== 'true');
    });
  })();

  /* ------------------------------------------------------------------ *
   * 4c. Video lightbox.
   *
   *     Every trigger is a real anchor pointing straight at its .mp4 file
   *     (written without the attribute spelled out here, because build.js
   *     scans this file for asset references and would try to ship it).
   *     That is deliberate:
   *     with JS off, or if this module throws, the link still plays the clip
   *     in the browser's own player. This only upgrades that.
   *
   *     The <video> carries no src until something opens it, and the src is
   *     removed again on close. Three clips come to 13MB — a <video> sitting
   *     in the DOM with a src is a download waiting to happen on every page
   *     load, even with preload="none" honoured, and not every browser
   *     honours it.
   * ------------------------------------------------------------------ */
  (function videoLightbox() {
    var dlg = document.getElementById('player');
    var vid = document.getElementById('lb-video');
    var img = document.getElementById('lb-image');
    var title = document.getElementById('lb-title');
    var closeBtn = document.getElementById('lb-close');

    // Without <dialog> support the plain links are the fallback, and they
    // work. Leaving them alone is better than a half-built overlay.
    if (!dlg || !vid || !img || !title || !closeBtn || typeof dlg.showModal !== 'function') return;

    // One dialog serves both kinds. The file extension decides which slot is
    // used, so a trigger only has to point at the file it wants shown.
    function isVideo(src) { return /\.(mp4|webm|mov)(\?|$)/i.test(src); }

    var opener = null;   // so focus can go back where it came from

    function open(src, label, trigger) {
      opener = trigger || null;
      title.innerHTML = label || '';

      if (!isVideo(src)) {
        img.setAttribute('src', src);
        /* Gallery images carry no visible title, so the description comes from
           the thumbnail that was clicked. Without this the full-size image
           would open with an empty alt — the one place a screen reader most
           needs it, since the picture is now the entire content. */
        var thumb = trigger && trigger.querySelector ? trigger.querySelector('img') : null;
        img.setAttribute('alt',
          (label || (thumb && thumb.getAttribute('alt')) || '').replace(/<[^>]+>/g, ''));
        img.hidden = false;
        vid.hidden = true;
        dlg.showModal();
        return;
      }

      img.hidden = true;
      vid.hidden = false;
      vid.setAttribute('src', src);
      dlg.showModal();
      // Autoplay can be refused (a policy, a data saver, reduced motion on
      // some platforms). The controls are right there, so a refusal is not
      // an error worth reporting — it just means the visitor presses play.
      var p = vid.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    }

    function close() {
      // Dropping the image src too: a 3264px photograph held in a hidden
      // element is memory nobody is looking at.
      img.removeAttribute('src');
      img.hidden = true;
      vid.pause();
      // removeAttribute, not src = '' — an empty src resolves against the
      // page URL and the browser fetches the document again as media.
      vid.removeAttribute('src');
      vid.load();
      title.textContent = '';
      if (opener && opener.focus) opener.focus();
      opener = null;
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // new tab
      if (!e.target || !e.target.closest) return;
      var trigger = e.target.closest('[data-video],[data-image]');
      if (!trigger) return;
      var src = trigger.getAttribute('href');
      if (!src) return;
      e.preventDefault();
      open(src, trigger.getAttribute('data-title'), trigger);
    });

    closeBtn.addEventListener('click', function () { dlg.close(); });

    // Clicking the backdrop closes it. The dialog element IS the backdrop
    // area, so a click landing on the dialog itself rather than on its inner
    // panel means the visitor clicked outside the video.
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
    });

    // Fires for the close button, the backdrop and the Escape key alike, so
    // the teardown lives here once instead of at each of the three.
    dlg.addEventListener('close', close);
  })();

  /* ------------------------------------------------------------------ *
   * 5. Booking CTAs hand focus to the form.
   *
   *    Fifteen buttons on this page point at #booking. A bare hash jump
   *    scrolls the page but leaves focus on the button the visitor just
   *    left, so anyone driving by keyboard arrives looking at the form and
   *    still has to tab through every link above it to reach the first
   *    field — the jump was visual only.
   *
   *    The scroll itself is left alone: no preventDefault, so it stays the
   *    browser's own smooth scroll, the hash still updates and the back
   *    button still walks back out. Only focus is moved, and only once the
   *    travel has settled.
   * ------------------------------------------------------------------ */
  (function bookingFocus() {
    var first = document.getElementById('f-name');
    if (!first) return;

    // preventScroll is the whole reason this is safe to do mid-flight:
    // without it, focus() yanks the page into position itself and fights
    // the smooth scroll that is still running.
    function land() {
      try { first.focus({ preventScroll: true }); }
      catch (e) { first.focus(); }
    }

    function afterTravel(fn) {
      // Reduced motion turns the smooth scroll off (html{scroll-behavior:auto}),
      // so the page is already there and waiting would only add lag.
      if (reduced.matches) { fn(); return; }
      if (!('onscrollend' in window)) { setTimeout(fn, 620); return; }

      var done = false;
      function settle() {
        if (done) return;
        done = true;
        window.removeEventListener('scrollend', settle);
        clearTimeout(bail);
        fn();
      }
      // scrollend never fires when the page was already in position, so the
      // timeout is the real path for a CTA clicked from inside #booking.
      var bail = setTimeout(settle, 900);
      window.addEventListener('scrollend', settle);
    }

    document.addEventListener('click', function (e) {
      // A modified or middle click is a new tab, not a trip down this page.
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!e.target || !e.target.closest) return;
      if (!e.target.closest('a[href="#booking"]')) return;
      afterTravel(land);
    });
  })();

  /* ------------------------------------------------------------------ *
   * 6. Booking form
   * ------------------------------------------------------------------ */
  var form = document.getElementById('bookform');
  var status = document.getElementById('formstatus');
  var submit = document.getElementById('submit');
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (form && status && submit) {

  function setError(el, msg) {
    var slot = document.querySelector('[data-err="' + el.id + '"]');
    if (slot) slot.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
  }
  function clearError(el) {
    var slot = document.querySelector('[data-err="' + el.id + '"]');
    if (slot) slot.textContent = '';
    el.removeAttribute('aria-invalid');
  }

  function checkField(el) {
    var v = (el.value || '').trim();

    if (el.hasAttribute('required') && !v) {
      setError(el, el.id === 'f-type' ? 'Choose corporate or private.' : 'This one is needed.');
      return false;
    }
    if (el.id === 'f-email' && v && !EMAIL.test(v)) {
      setError(el, 'That email address looks incomplete.');
      return false;
    }
    if (el.id === 'f-date' && v) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var picked = new Date(v + 'T00:00:00');
      if (isNaN(picked.getTime())) { setError(el, 'Pick a date from the calendar.'); return false; }
      if (picked < today) { setError(el, 'That date has already passed. Pick a later one.'); return false; }
    }
    if (el.id === 'f-guests' && v) {
      var n = Number(v);
      if (!isFinite(n) || n < 1 || Math.floor(n) !== n) {
        setError(el, 'Use a whole number of guests.');
        return false;
      }
    }
    if (el.id === 'f-phone' && v && v.replace(/[^\d]/g, '').length < 7) {
      setError(el, 'That phone number looks too short.');
      return false;
    }

    clearError(el);
    return true;
  }

  /* Ticking "text me" without leaving a number is a dead end, and it would
     also record a consent to SMS against no number at all - which is worse
     than useless if the consent is ever audited. */
  var fields = Array.prototype.slice.call(
    form.querySelectorAll('input, select, textarea')
  );

  /* There was a checkSmsUsable() here that blocked the submit when the SMS box
     was ticked and the phone field was empty. It is gone, deliberately.

     Both consent boxes are optional and must never stop the form going
     through. The check was also dead in practice — the phone field is
     required, so it can never be empty at submit time — and a rule that can
     only ever fire as a false positive is worse than no rule. */

  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value.trim() || el.hasAttribute('required')) checkField(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') checkField(el); });
    el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true') checkField(el); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var ok = true, firstBad = null;
    fields.forEach(function (el) {
      if (!checkField(el)) { ok = false; if (!firstBad) firstBad = el; }
    });

    if (!ok) {
      status.textContent = 'Check the highlighted fields and send again.';
      status.className = 'formnote is-bad';
      if (firstBad) firstBad.focus();
      return;
    }

    var payload = {};
    fields.forEach(function (el) {
      if (!el.name) return;
      // A checkbox reports its value attribute whether or not it is ticked,
      // so reading .value here would record consent from everyone.
      payload[el.name] = (el.type === 'checkbox')
        ? (el.checked ? 'Yes' : 'No')
        : el.value.trim();
    });

    /* The dial code is meaningless on its own, so it is joined to the number
       here rather than sent as a second field every endpoint would have to
       know how to recombine. An empty phone stays empty — "+1" by itself is
       not a phone number, and sending one would look like a real value. */
    if (payload.phone) {
      // A pasted international number already carries its own prefix.
      // Prefixing again would produce "+1 +44 20 7946 0000".
      payload.phone = payload.phone.charAt(0) === '+'
        ? payload.phone
        : ((payload.dial || '') + ' ' + payload.phone).trim();
    }
    delete payload.dial;

    submit.classList.add('is-sending');
    submit.disabled = true;
    status.textContent = 'Checking your inquiry.';
    status.className = 'formnote';

    sendInquiry(payload)
      .then(function () {
        // GoHighLevel accepted it: clear the form and the "Checking" line,
        // then confirm in the pop-up. Only this path opens it.
        form.reset();
        fields.forEach(clearError);
        status.textContent = '';
        status.className = 'formnote';
        openCallModal(submit);
      })
      .catch(function (err) {
        // Two different failures, two different truths. Neither claims the
        // inquiry arrived, because in neither case do we know that it did.
        status.textContent = (err && err.message === 'not-configured')
          ? 'This form is not connected yet, so nothing was sent. Please email events@magicsquad.vegas or call (207) 458-3115.'
          : 'That did not send. Please email events@magicsquad.vegas or call (207) 458-3115 and we will pick it up there.';
        status.className = 'formnote is-bad';
      })
      .then(function () {
        submit.classList.remove('is-sending');
        submit.disabled = false;
      });
  });

  /* ==================================================================== *
   * GO HIGH LEVEL  --  inbound webhook
   * --------------------------------------------------------------------
   * LIVE. Inquiries POST to the workflow's Inbound Webhook trigger.
   * Verified 2026-09-17: preflight and POST both return
   * Access-Control-Allow-Origin: *, and the endpoint answers 200 with
   * {"status":"Success: test request received"} — so the browser can post
   * to it directly and no server-side proxy is needed.
   *
   * The GHL side still needs its actions wired: open the workflow, read the
   * captured payload off the Inbound Webhook trigger, map the keys below
   * onto contact fields, and add a Create/Update Contact action. Without
   * that action the payload arrives and nothing is recorded.
   *
   * To point this at a different workflow, replace GHL_WEBHOOK. Leave it as
   * an empty string and the form reverts to validating and saying plainly
   * that nothing was sent, rather than pretending to deliver.
   *
   * ⚠ This URL ships inside script.js, so it is public to anyone who views
   *   source. That is how a browser-to-webhook POST works, and it means
   *   someone could push junk contacts into the workflow. Acceptable for a
   *   booking form; if it gets abused, move this call behind a Netlify
   *   Function and keep the URL in an environment variable instead.
   * ==================================================================== */
  var GHL_WEBHOOK = 'https://services.leadconnectorhq.com/hooks/p42pZbPGavSVSjo9bBLQ/webhook-trigger/67db4f1a-eb82-436c-925c-b97b3211260b';
  var GHL_TIMEOUT = 15000;       // ms before we stop waiting and say so

  // The exact sentence the visitor was shown, taken from the page itself, so
  // the record can never describe wording nobody was given.
  function consentWording(id) {
    var lab = document.querySelector('label[for="' + id + '"]');
    return lab ? lab.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  /* ------------------------------------------------------------------ *
   * Confirmation pop-up (#callmodal), opened once the send succeeds.
   *
   * showModal() makes the page behind inert and turns Esc into a "cancel".
   * On top of that: Tab and Shift+Tab loop between the two buttons, a click
   * on the backdrop closes it, the page cannot scroll behind it, and focus
   * goes back to the submit button afterwards. Every way of closing runs
   * through closeCallModal(), which plays the opening in reverse first.
   * ------------------------------------------------------------------ */
  var callModal = document.getElementById('callmodal');
  var callModalReturn = null;
  var callModalClosing = false;

  function openCallModal(returnTo) {
    if (!callModal || callModal.open) return;
    callModalReturn = returnTo || null;
    callModalClosing = false;
    document.documentElement.classList.add('is-modal-open');
    if (typeof callModal.showModal === 'function') callModal.showModal();
    else callModal.setAttribute('open', '');
    // The corner x comes first in the source; focus lands on Close instead,
    // the action a visitor most likely wants after reading two lines.
    var primary = callModal.querySelector('.cmodal__close');
    if (primary) primary.focus();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { callModal.classList.add('is-in'); });
    });
  }

  function closeCallModal() {
    if (!callModal || !callModal.open || callModalClosing) return;
    callModalClosing = true;
    callModal.classList.remove('is-in');
    setTimeout(function () {
      if (typeof callModal.close === 'function') callModal.close();
      else callModal.removeAttribute('open');
      document.documentElement.classList.remove('is-modal-open');
      callModalClosing = false;
      if (callModalReturn && callModalReturn.focus) callModalReturn.focus();
      callModalReturn = null;
    }, reduced.matches ? 0 : 220);
  }

  if (callModal) {
    callModal.addEventListener('click', function (e) {
      // The dialog element itself is the backdrop area, so a click that lands
      // on it rather than inside the card was a click outside the card.
      if (e.target === callModal || (e.target.closest && e.target.closest('[data-cmodal-close]'))) {
        closeCallModal();
      }
    });
    // Esc: replace the browser's instant close with the animated one, so
    // focus is returned the same way as every other exit.
    callModal.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeCallModal();
    });
    callModal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = callModal.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function sendInquiry(data) {
    if (!GHL_WEBHOOK) {
      return Promise.reject(new Error('not-configured'));
    }

    /* GHL maps whatever keys arrive, so the payload is flat and named for
       what a person would call each thing. firstName/lastName are split out
       alongside the whole name because GHL's contact record wants them
       separately, and asking the visitor for two fields to satisfy that
       would be making them do the system's work. */
    var whole = (data.name || '').trim().replace(/\s+/g, ' ');
    var cut = whole.lastIndexOf(' ');
    var body = {
      name: whole,
      firstName: cut === -1 ? whole : whole.slice(0, cut),
      lastName: cut === -1 ? '' : whole.slice(cut + 1),
      email: data.email || '',
      phone: data.phone || '',
      /* A2P 10DLC evidence, kept as TWO records because a carrier treats the
         two permissions as different things. A complaint or an audit can ask
         you to show that a specific person agreed, at a specific moment, to
         specific wording — so for each box: the answer, the exact sentence,
         and the timestamp.

         The wording is read out of the live label rather than duplicated here.
         A copy would drift the first time the page is edited, and the record
         would then describe something nobody was ever shown. */
      sms_consent_transactional: data.sms_consent_transactional === 'Yes' ? 'Yes' : 'No',
      sms_consent_transactional_text: data.sms_consent_transactional === 'Yes' ? consentWording('f-sms') : '',
      sms_consent_transactional_at: data.sms_consent_transactional === 'Yes' ? new Date().toISOString() : '',

      sms_consent_marketing: data.sms_consent_marketing === 'Yes' ? 'Yes' : 'No',
      sms_consent_marketing_text: data.sms_consent_marketing === 'Yes' ? consentWording('f-sms-mkt') : '',
      sms_consent_marketing_at: data.sms_consent_marketing === 'Yes' ? new Date().toISOString() : '',

      /* The old key, still sent, mirroring the transactional box.
         GoHighLevel maps on key name, and there is already a workflow mapped
         to smsConsent. Renaming without this would have silently dropped
         consent from every lead until someone noticed — which is exactly how
         five fields arrived blank on this form once before.
         DELETE THIS LINE once GHL is remapped to sms_consent_transactional. */
      smsConsent: data.sms_consent_transactional === 'Yes' ? 'yes' : 'no',
      /* The form no longer asks for a date, venue, type or headcount - an
         early-stage inquirer has none of them and every one was a reason to
         abandon. They are sent as empty strings rather than dropped so the
         GHL field mapping keeps working untouched. */
      eventDate: '',
      eventType: '',
      guestCount: '',
      venue: '',
      message: data.message || '',
      requestType: 'Call request',
      source: 'Website booking form',
      pageUrl: window.location.href,
      submittedAt: new Date().toISOString()
    };

    // A request with no ceiling leaves the button spinning forever on a dead
    // network, which reads as "still working" when it is not.
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, GHL_TIMEOUT) : null;

    return fetch(GHL_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('GHL returned ' + r.status);
    }, function (err) {
      if (timer) clearTimeout(timer);
      /* A TypeError with no status is the signature of a blocked
         cross-origin request, not of a rejected one — the POST may well have
         arrived and the browser simply refused to show us the response. It
         is reported as a failure regardless: telling someone their inquiry
         was received when we cannot confirm it is worse than asking them to
         email. If this turns out to be the failure mode, the fix is the
         Netlify Function proxy noted above, not a more hopeful message. */
      throw err;
    });
  }

  }  /* end form guard — opened at `if (form && status && submit)` so this
        file is safe on squad.html, which has no booking form */

  /* ------------------------------------------------------------------ *
   * 7. Footer year
   * ------------------------------------------------------------------ */
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
