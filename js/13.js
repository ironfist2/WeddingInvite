(function() {
                var stage = document.getElementById('ssDcStage');
                var nameEl = document.getElementById('ssDcName');
                var info  = document.getElementById('ssDcInfo');
                var dots  = document.getElementById('ssDcDots');
                if (!stage) return;

                var EVENTS = [
                    { name: 'Ring Ceremony', img: 'image/dc-sangeet.webp', theme: 'All that glitters', palette: ['#002368', '#a28f03', '#006f55', '#f9f9f6'] },
                    { name: 'Haldi', img: 'image/dc-haldi.webp', theme: 'Sunshine yellow', palette: ['#e8a800', '#f6cf45', '#fbe7a1', '#1f5a3a'] },
                    { name: 'Wedding', img: 'image/dc-wedding.webp', theme: 'The royal ensemble', palette: ['#6e0f1f', '#a3122e', '#c8a24a', '#efe3c8'] },
                ];

                var N = EVENTS.length;
                var current = 0;          /* Mehendi centred first */
                var cards = [];

                /* ---------- build ---------- */
                EVENTS.forEach(function(ev, i) {
                    var c = document.createElement('div');
                    c.className = 'ss-dc-card';
                    c.setAttribute('aria-hidden', 'true');
                    var im = document.createElement('img');
                    im.src = ev.img;
                    im.alt = ev.name + ' dress code';
                    im.loading = 'lazy';
                    c.appendChild(im);
                    c.addEventListener('click', function() {
                        var rel = offset(i);
                        if (rel !== 0) go(rel);
                    });
                    stage.appendChild(c);
                    cards.push(c);

                    var d = document.createElement('button');
                    d.type = 'button';
                    d.setAttribute('role', 'tab');
                    d.setAttribute('aria-label', ev.name);
                    d.addEventListener('click', function() { jump(i); });
                    dots.appendChild(d);
                });

                /* shortest circular distance from current to i, in -2..2 for N=5 */
                function offset(i) {
                    var half = Math.floor(N / 2);
                    return ((i - current + half + N * 8) % N) - half;
                }

                function step() {
                    return Math.min(stage.getBoundingClientRect().width * 0.27, 265);
                }

                var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

                /* ---------- render: everything derives from one value, so it can't desync ---------- */
                function layoutU(shift) {
                    var s = step();

                    cards.forEach(function(c, i) {
                        var rel = offset(i) + shift;   /* cards move WITH the finger */
                        var a = Math.abs(rel);
                        var scale = Math.max(0.58, 1.12 - a * 0.30);   /* centre enlarged to 1.12 */
                        var y = -50 + Math.min(a, 1.6) * 6.5;          /* pops down as it leaves */
                        var op = a > 1.85 ? 0 : Math.max(0, 1 - a * 0.42);
                        var blur = Math.min(3.4, Math.max(0, a - 0.06) * 2.8);

                        c.style.transform = 'translate3d(' + (rel * s).toFixed(2) + 'px, ' + y.toFixed(2) + '%, 0) scale(' + scale.toFixed(4) + ')';
                        c.style.opacity = op.toFixed(3);
                        c.style.filter = blur < 0.12 ? 'none' : 'blur(' + blur.toFixed(2) + 'px)';
                        c.style.setProperty('--veil', Math.min(1, a * 1.15).toFixed(3));
                        c.style.zIndex = String(10 - Math.round(a * 3));

                        c.classList.toggle('is-centre', a < 0.5);
                        c.classList.toggle('is-side', a >= 0.5 && a < 1.85);
                        c.classList.toggle('is-hidden', a >= 1.85);
                        c.setAttribute('aria-hidden', (Math.round(offset(i)) === 0 && Math.abs(shift) < 0.02) ? 'false' : 'true');
                    });

                    Array.prototype.forEach.call(dots.children, function(d, i) {
                        d.classList.toggle('is-on', i === current);
                        d.setAttribute('aria-selected', i === current ? 'true' : 'false');
                    });
                }

                function layout(dragPx) {
                    layoutU((dragPx || 0) / step());
                }

                /* ---------- the glide: eased shift -> 0 with a soft overshoot ----------
                   The overshoot carries every property past centre and back together:
                   the incoming card swells slightly beyond full size (pop UP) at the
                   exact moment the outgoing card dips below its resting side scale
                   (pop DOWN), then both settle. One curve, no separate animations. */
                var raf = null;

                function easeOutBack(t) {
                    var k = 1.24;   /* gentle spring, ~4% overshoot */
                    t = t - 1;
                    return 1 + (k + 1) * t * t * t + k * t * t;
                }

                function glide(fromShift) {
                    if (raf) cancelAnimationFrame(raf);
                    if (reduceMotion) { layoutU(0); return; }
                    var dist = Math.abs(fromShift);
                    var dur = 420 + 240 * Math.min(dist, 1.3);   /* farther = a touch longer */
                    var t0 = performance.now();

                    function frame(now) {
                        var t = Math.min(1, (now - t0) / dur);
                        var e = easeOutBack(t);
                        layoutU(fromShift * (1 - e));
                        if (t < 1) raf = requestAnimationFrame(frame);
                        else { raf = null; layoutU(0); }
                    }
                    raf = requestAnimationFrame(frame);
                }

                function paintInfo() {
                    var ev = EVENTS[current];
                    if (nameEl) {
                        nameEl.innerHTML =
                            '<h3 class="ss-dc-name">' + ev.name + '</h3>' +
                            '<div class="ss-dc-rule" aria-hidden="true"></div>';
                    }
                    info.innerHTML =
                        '<p class="ss-dc-theme">' + ev.theme + '</p>' +
                        '<div class="ss-dc-palette" aria-hidden="true">' +
                            ev.palette.map(function(c) {
                                return '<i style="background:' + c + '"></i>';
                            }).join('') +
                        '</div>';
                }

                function swapInfo() {
                    info.classList.add('is-out');
                    if (nameEl) nameEl.classList.add('is-out');
                    setTimeout(function() {
                        paintInfo();
                        info.classList.remove('is-out');
                        if (nameEl) nameEl.classList.remove('is-out');
                    }, 260);
                }

                /* circular — current always wraps, so there is no end to hit.
                   dragPx hands the glide the exact shift the finger left off at,
                   so release -> settle is one continuous motion. */
                function go(dir, dragPx) {
                    var carried = (dragPx || 0) / step();
                    current = (current + dir + N * 8) % N;
                    swapInfo();
                    /* offsets just shrank by dir, so the same on-screen frame is
                       shift = carried + dir; glide carries it home to zero */
                    glide(carried + dir);
                    startAuto();
                }

                function jump(i) {
                    if (i === current) return;
                    var d = ((i - current + Math.floor(N / 2) + N * 8) % N) - Math.floor(N / 2);
                    current = i;
                    swapInfo();
                    glide(d);   /* arrive from the side it was on */
                    startAuto();
                }

                /* ---------- drag / swipe ---------- */
                var dragging = false, startX = 0, startY = 0, dx = 0, pid = null;
                var axis = null;      /* null = undecided, 'x' = ours, 'y' = the page scrolls */
                var touching = false;

                /* ---------- automatic carousel ---------- */
                var autoTimer = null;
                var autoDelay = 2500;

                function stopAuto() {
                    if (autoTimer) {
                        clearInterval(autoTimer);
                        autoTimer = null;
                    }
                }

                function startAuto() {
                    stopAuto();
                    if (reduceMotion || document.hidden) return;
                    autoTimer = setInterval(function() {
                        go(1);
                    }, autoDelay);
                }

                function down(e) {
                    stopAuto();
                    if (e.button !== undefined && e.button !== 0) return;
                    if (raf) { cancelAnimationFrame(raf); raf = null; layoutU(0); }
                    dragging = true;
                    axis = null;
                    dx = 0;
                    var p = e.touches ? e.touches[0] : e;
                    startX = p.clientX;
                    startY = p.clientY;
                    touching = (e.pointerType === 'touch') || !!e.touches;
                    stage.classList.add('ss-dc-grabbing');
                    if (e.pointerId !== undefined) {
                        pid = e.pointerId;
                        try { stage.setPointerCapture(pid); } catch (err) {}
                    }
                }

                function movePtr(e) {
                    if (!dragging) return;
                    var p = e.touches ? e.touches[0] : e;
                    var mx = p.clientX - startX;
                    var my = p.clientY - startY;

                    /* first few pixels decide who owns the gesture */
                    if (axis === null) {
                        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
                        if (Math.abs(my) > Math.abs(mx)) {
                            /* vertical intent — hand the gesture back to the page */
                            axis = 'y';
                            release();
                            layout();
                            return;
                        }
                        axis = 'x';
                        stage.classList.add('ss-dc-drag', 'ss-dc-lockx');
                    }

                    if (axis !== 'x') return;
                    dx = mx;
                    if (e.cancelable) e.preventDefault();
                    layout(dx);
                }

                function release() {
                    dragging = false;
                    stage.classList.remove('ss-dc-drag', 'ss-dc-grabbing');
                    if (pid !== null) {
                        try { stage.releasePointerCapture(pid); } catch (err) {}
                        pid = null;
                    }
                    /* give scrolling back once the finger is up */
                    setTimeout(function() { stage.classList.remove('ss-dc-lockx'); }, 0);
                }

                function up() {
                    if (!dragging) return;
                    var wasX = (axis === 'x');
                    release();
                    if (!wasX) { axis = null; dx = 0; return; }
                    var threshold = Math.min(step() * 0.28, 62);
                    if (dx <= -threshold) go(1, dx);
                    else if (dx >= threshold) go(-1, dx);
                    else glide(dx / step());   /* not far enough — spring back */
                    axis = null;
                    dx = 0;
                    startAuto();
                }

                stage.addEventListener('mouseenter', stopAuto);
                stage.addEventListener('mouseleave', startAuto);
                stage.addEventListener('focusin', stopAuto);
                stage.addEventListener('focusout', startAuto);

                /* pointermove can't cancel a scroll on its own — this can */
                stage.addEventListener('touchmove', function(e) {
                    if (dragging && axis === 'x' && e.cancelable) e.preventDefault();
                }, { passive: false });

                var prevBtn = document.getElementById('ssDcPrev');
                var nextBtn = document.getElementById('ssDcNext');
                [prevBtn, nextBtn].forEach(function(b) {
                    if (!b) return;
                    /* arrows must never begin a drag on the stage beneath them */
                    ['pointerdown', 'mousedown', 'touchstart'].forEach(function(evt) {
                        b.addEventListener(evt, function(e) { e.stopPropagation(); }, { passive: true });
                    });
                });
                if (prevBtn) prevBtn.addEventListener('click', function() { go(-1); });
                if (nextBtn) nextBtn.addEventListener('click', function() { go(1); });

                if (window.PointerEvent) {
                    stage.addEventListener('pointerdown', down);
                    stage.addEventListener('pointermove', movePtr);
                    stage.addEventListener('pointerup', up);
                    stage.addEventListener('pointercancel', up);
                } else {
                    stage.addEventListener('mousedown', down);
                    window.addEventListener('mousemove', movePtr);
                    window.addEventListener('mouseup', up);
                    stage.addEventListener('touchstart', down, { passive: true });
                    stage.addEventListener('touchmove', movePtr, { passive: false });
                    window.addEventListener('touchend', up);
                }

                /* ---------- trackpad / wheel ---------- */
                var wheelLock = false;
                stage.addEventListener('wheel', function(e) {
                    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
                    if (!d || Math.abs(d) < 6) return;   /* vertical scroll passes through */
                    e.preventDefault();
                    if (wheelLock) return;
                    wheelLock = true;
                    go(d > 0 ? 1 : -1);
                    setTimeout(function() { wheelLock = false; }, 520);
                }, { passive: false });

                /* ---------- keyboard ---------- */
                stage.tabIndex = 0;
                stage.addEventListener('keydown', function(e) {
                    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
                    if (e.key === 'ArrowLeft')  { e.preventDefault(); go(-1); }
                });

                window.addEventListener('resize', function() { layout(); });

                document.addEventListener('visibilitychange', function() {
                    if (document.hidden) stopAuto();
                    else startAuto();
                });

                if ('IntersectionObserver' in window) {
                    var autoIo = new IntersectionObserver(function(entries) {
                        if (entries[0].isIntersecting) startAuto();
                        else stopAuto();
                    }, { threshold: 0.35 });
                    autoIo.observe(stage);
                } else {
                    startAuto();
                }

                paintInfo();
                layoutU(0);
                /* small entrance: Mehendi rises into place on first view */
                if (!reduceMotion && 'IntersectionObserver' in window) {
                    var seen = false;
                    var io = new IntersectionObserver(function(entries) {
                        if (seen || !entries[0].isIntersecting) return;
                        seen = true;
                        io.disconnect();
                        glide(0.24);
                    }, { threshold: 0.35 });
                    io.observe(stage);
                }
            })();