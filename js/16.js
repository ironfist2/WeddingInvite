/* tint the mobile browser bar maroon while a maroon band is under it */
            (function() {
                var IVORY = '#f9f0e0', MAROON = '#5A1322';
                var meta = document.querySelector('meta[name="theme-color"]');
                var bands = document.querySelectorAll('.ss-band-maroon');
                if (!bands.length || !('IntersectionObserver' in window)) return;
                var under = 0, current = null;
                function paint() {
                    /* while the envelope is up the bars stay maroon (CSS) */
                    if (!document.documentElement.classList.contains('ss-open') || window.ssBarsFading) return;
                    var c = under > 0 ? MAROON : IVORY;
                    if (c === current) return;
                    current = c;
                    if (meta) meta.setAttribute('content', c);
                    document.documentElement.style.backgroundColor = c;
                    document.body.style.backgroundColor = c;
                }
                var io = new IntersectionObserver(function(entries) {
                    entries.forEach(function(e) {
                        var was = e.target.__ssUnder === true;
                        if (e.isIntersecting !== was) {
                            e.target.__ssUnder = e.isIntersecting;
                            under += e.isIntersecting ? 1 : -1;
                        }
                    });
                    paint();
                }, { rootMargin: '0px 0px -97% 0px', threshold: 0 });
                Array.prototype.forEach.call(bands, function(b) { io.observe(b); });
                window.ssPaintBars = function() { current = null; paint(); };
                paint();
            })();
