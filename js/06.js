/* keep the hero video playing at all times — browsers pause muted
               autoplay video on tab switch, after the welcome sequence, on
               low-power mode prompts, and when a media session takes over */
            (function() {
                var v = document.getElementById('ssHeroVideo');
                if (!v) return;

                function kick() {
                    if (!v.paused && !v.ended) return;
                    v.muted = true;
                    v.defaultMuted = true;
                    var p = v.play();
                    if (p && p.catch) p.catch(function() {});
                }

                v.addEventListener('loadedmetadata', kick);
                v.addEventListener('canplay', kick);
                v.addEventListener('pause', kick);
                v.addEventListener('stalled', kick);
                v.addEventListener('suspend', kick);
                v.addEventListener('ended', kick);

                document.addEventListener('visibilitychange', function() {
                    if (!document.hidden) kick();
                });
                window.addEventListener('pageshow', kick);
                window.addEventListener('focus', kick);

                /* the first real gesture unblocks playback where autoplay was refused */
                ['click', 'touchstart', 'keydown'].forEach(function(evt) {
                    document.addEventListener(evt, kick, { passive: true });
                });

                /* the welcome overlay covers the page at load; nudge again once it clears */
                document.addEventListener('ss:date-revealed', kick);
                setInterval(kick, 2000);
                kick();
            })();

            /* replaces tilda-animation-2.0's scroll-triggered "fadein" */
            (function() {
                var targets = document.querySelectorAll('#ssHero .ss-fadein');
                if (!targets.length) return;
                if (!('IntersectionObserver' in window)) {
                    Array.prototype.forEach.call(targets, function(el) { el.classList.add('ss-in-view'); });
                    return;
                }
                var io = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('ss-in-view');
                            io.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.15 });
                Array.prototype.forEach.call(targets, function(el) { io.observe(el); });
            })();
