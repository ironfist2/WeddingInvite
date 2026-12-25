(function() {
                var loader = document.getElementById('weiLoader');
                if (!loader) { document.body.classList.add('wei-ready'); return; }
                var bar   = loader.querySelector('.wl-bar span');
                var img   = document.getElementById('weiImg');
                     /* Only wait for what is visible before the guest taps. Videos
                         load on demand so a slow connection can show the invitation
                         still without first downloading every animation. */
                     var need = { still: 0.80, fonts: 0.20 };
                var have = {};
                     var MIN_MS = 450;
                     var MAX_MS = 5000;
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
