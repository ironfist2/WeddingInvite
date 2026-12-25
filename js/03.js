(function() {
                var loader = document.getElementById('weiLoader');
                if (!loader) { document.body.classList.add('wei-ready'); return; }
                var bar   = loader.querySelector('.wl-bar span');
                var img   = document.getElementById('weiImg');
                var video = document.getElementById('weiVideo');

                /* what the first tap depends on, and how much of the bar each
                   one is worth. The still is the most visible, the film is what
                   a tap starts, the fonts set the "Tap to open" label. */
                var need = { still: 0.30, film: 0.30, card: 0.30, fonts: 0.10 };
                var have = {};
                var MIN_MS = 900;     /* long enough to read, never a flash */
                var MAX_MS = 11000;   /* a slow phone still gets in */
                var t0 = Date.now();
                var shown = 0.04, finishing = false, gone = false;

                function got(key) {
                    if (have[key]) return;
                    have[key] = true;
                    for (var k in need) if (!have[k]) return;
                    finish();
                }

                /* the still */
                if (img.complete && img.naturalWidth) got('still');
                else {
                    img.addEventListener('load',  function() { got('still'); }, { once: true });
                    img.addEventListener('error', function() { got('still'); }, { once: true });
                }

                /* the film: buffered far enough to play straight through. It
                   runs at ~3 Mbps, so "can start" is not enough on slow data —
                   it would start and then freeze on its opening frames. */
                function filmReady() {
                    if (video.readyState >= 4) got('film');

                    /* the rest of the page's media waits for the WHOLE film, not
                       just a playable start: "can play through" is the browser's
                       estimate at today's bandwidth, and opening the gate splits
                       that bandwidth again mid-film */
                    var b = video.buffered;
                    if (video.duration && b.length &&
                        b.end(b.length - 1) >= video.duration - 0.15) {
                        if (window.ssMedia) window.ssMedia.release();
                    }
                }
                filmReady();
                ['canplaythrough', 'progress', 'loadeddata'].forEach(function(ev) {
                    video.addEventListener(ev, filmReady);
                });
                video.addEventListener('error', function() {
                    got('film');
                    if (window.ssMedia) window.ssMedia.release();
                }, { once: true });

                /* the swipe-to-reveal card's video. It is scrubbed by the finger,
                   so it needs to be fully downloaded, not just playable — every
                   part of it must be there to jump to. The card sits far down the
                   page, so look for it once the page has been parsed. */
                function hookCard() {
                    var cv = document.getElementById('ssRevealVideo');
                    if (!cv) { got('card'); return; }
                    function cardReady() {
                        var b = cv.buffered;
                        if (cv.duration && b.length && b.end(b.length - 1) >= cv.duration - 0.15) {
                            got('card');
                        }
                    }
                    cardReady();
                    ['progress', 'canplaythrough', 'loadeddata', 'suspend'].forEach(function(ev) {
                        cv.addEventListener(ev, cardReady);
                    });
                    cv.addEventListener('error', function() { got('card'); }, { once: true });
                }
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', hookCard);
                } else {
                    hookCard();
                }

                /* the fonts */
                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(function() { got('fonts'); },
                                              function() { got('fonts'); });
                } else {
                    got('fonts');
                }

                setTimeout(finish, MAX_MS);

                function finish() { finishing = true; }

                /* the bar: real milestones, plus a slow creep between them so a
                   long wait never looks frozen */
                function tick() {
                    if (gone) return;
                    var elapsed = Date.now() - t0;
                    var target = 0.04;
                    for (var k in need) if (have[k]) target += need[k] * 0.9;
                    target = Math.max(target, 0.82 * (1 - Math.exp(-elapsed / 2600)));
                    if (finishing) target = 1;
                    shown += (target - shown) * (finishing ? 0.18 : 0.06);
                    bar.style.transform = 'scaleX(' + Math.min(1, shown).toFixed(4) + ')';

                    if (finishing && shown > 0.985 && elapsed >= MIN_MS) {
                        gone = true;
                        bar.style.transform = 'scaleX(1)';
                        /* let the full line sit for a beat, then leave */
                        loader.classList.add('wl-full');
                        setTimeout(function() {
                            document.body.classList.add('wei-ready');
                            loader.classList.add('wl-out');
                        }, 450);
                        /* after the settle (450ms) and the 700ms fade */
                        setTimeout(function() {
                            if (loader.parentNode) loader.parentNode.removeChild(loader);
                        }, 1300);
                        return;
                    }
                    requestAnimationFrame(tick);
                }
                requestAnimationFrame(tick);
            })();
