(function() {
                var overlay = document.getElementById('weiOverlay');
                var videoWrap = document.getElementById('weiVideoWrap');
                var video = document.getElementById('weiVideo');
                var audio = document.getElementById('weiAudio');
                var audioBtn = document.getElementById('weiAudioBtn');
                var iconPause = document.getElementById('weiIconPause');
                var iconPlay = document.getElementById('weiIconPlay');
                var done = false;
                var OVERLAY_FADE_MS = 0;
                var PROMPT_FADE_MS = 260;
                var tapWrap = document.getElementById('weiTapWrap');

                /* =============================================================
                   SEAL GLITTER
                   Tap → a spark runs round the wax seal leaving a glitter trail
                   (TRACE_MS), then the envelope film starts and the glitter
                   blooms into a wide ring around the seal that stays while the
                   flap opens, fading out with the film.
                   The seal's centre and radius are measured off welcome-bg.webp
                   (720 × 1280) as fractions of the artwork's width/height.
                   ============================================================= */
                var SEAL = { x: 354 / 720, y: 650 / 1280, r: 97 / 720 };
                var TRACE_MS = 950;
                /* the seal's height in welcome-bg.mp4 (fraction of frame height,
                   every 0.1s) as the flap lifts it — measured off the film, so
                   the ring knows when the flap is leaving it */
                var SEAL_RISE = [0.508,0.508,0.508,0.507,0.504,0.498,0.491,0.483,0.473,0.462,
                                 0.449,0.436,0.421,0.405,0.389,0.372,0.354,0.336,0.318,0.3,
                                 0.282,0.264,0.247,0.23,0.214,0.199,0.185,0.172,0.161,0.15,
                                 0.141,0.134,0.128,0.124,0.121,0.121];
                var RING_FADE_MS = 550;   /* how long the ring takes to go once the flap is out */
                var sparkle = (function() {
                    var cv = document.getElementById('weiSparkle');
                    if (!cv || !cv.getContext) return null;
                    var ctx = cv.getContext('2d');
                    var dpr = 1, W = 0, H = 0, cx = 0, cy = 0, sr = 40;
                    var parts = [];
                    var ring = [];
                    var t0 = 0, ringT0 = 0, raf = 0, phase = 0;   /* 0 idle, 1 trace, 2 ring */
                    var fadeT0 = 0, ih0 = 0, it0 = 0;
                    var vid = document.getElementById('weiVideo');

                    /* where the seal is on screen right now, following the film */
                    function sealScreenY() {
                        var t = vid && vid.currentTime ? vid.currentTime : 0;
                        var f = t * 10, i = Math.min(Math.floor(f), SEAL_RISE.length - 2);
                        var k = Math.min(f - i, 1);
                        var y = SEAL_RISE[i] + (SEAL_RISE[i + 1] - SEAL_RISE[i]) * k;
                        return it0 + ih0 * y;
                    }
                    var GOLDS = ['255,224,150', '255,206,112', '255,240,200', '238,186,92', '255,250,230'];

                    function measure() {
                        dpr = Math.min(window.devicePixelRatio || 1, 2);
                        W = window.innerWidth; H = window.innerHeight;
                        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
                        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                        /* the artwork is laid out at full height, centred, width
                           following its own aspect — find where it actually sits */
                        var img = document.getElementById('weiImg');
                        var r = img && img.getBoundingClientRect();
                        var iw = r && r.width ? r.width : H * 720 / 1280;
                        var ih = r && r.height ? r.height : H;
                        var il = r && r.width ? r.left : (W - iw) / 2;
                        var it = r && r.height ? r.top : 0;
                        ih0 = ih; it0 = it;
                        cx = il + iw * SEAL.x;
                        cy = it + ih * SEAL.y;
                        sr = iw * SEAL.r;
                    }

                    function rnd(a, b) { return a + Math.random() * (b - a); }
                    function gold() { return GOLDS[(Math.random() * GOLDS.length) | 0]; }

                    function emit(x, y, spread, n, life, speed) {
                        for (var i = 0; i < n; i++) {
                            var a = Math.random() * Math.PI * 2;
                            var v = rnd(0, speed);
                            parts.push({
                                x: x + rnd(-spread, spread), y: y + rnd(-spread, spread),
                                vx: Math.cos(a) * v, vy: Math.sin(a) * v - rnd(0, 0.02),
                                s: rnd(0.5, 2.1), c: gold(), born: performance.now(),
                                life: rnd(life * 0.5, life), tw: rnd(0, 6.28)
                            });
                        }
                    }

                    function star(x, y, size, alpha, c) {
                        ctx.fillStyle = 'rgba(' + c + ',' + alpha + ')';
                        ctx.beginPath();
                        ctx.arc(x, y, size, 0, 6.2832);
                        ctx.fill();
                        if (size > 1.5 && alpha > 0.5) {          /* the odd bright one gets a cross glint */
                            ctx.strokeStyle = 'rgba(' + c + ',' + (alpha * 0.55) + ')';
                            ctx.lineWidth = 0.6;
                            ctx.beginPath();
                            ctx.moveTo(x - size * 3, y); ctx.lineTo(x + size * 3, y);
                            ctx.moveTo(x, y - size * 3); ctx.lineTo(x, y + size * 3);
                            ctx.stroke();
                        }
                    }

                    function glow(x, y, r0, r1, a) {
                        var g = ctx.createRadialGradient(x, y, r0, x, y, r1);
                        g.addColorStop(0, 'rgba(255,214,130,0)');
                        g.addColorStop(0.5, 'rgba(255,206,112,' + a + ')');
                        g.addColorStop(1, 'rgba(255,190,90,0)');
                        ctx.fillStyle = g;
                        ctx.beginPath();
                        ctx.arc(x, y, r1, 0, 6.2832);
                        ctx.fill();
                    }

                    function buildRing() {
                        ring = [];
                        var n = Math.round(Math.min(1200, 700 + W * 1.2));
                        for (var i = 0; i < n; i++) {
                            ring.push({
                                a: Math.random() * 6.2832,
                                /* most grains hug the ring line, a few stray wide */
                                off: (Math.random() + Math.random() + Math.random() - 1.5) * 0.16,
                                s: rnd(0.5, 2.4), c: gold(), tw: rnd(0, 6.28),
                                sp: rnd(0.6, 2.2), drift: rnd(-0.00012, 0.00012)
                            });
                        }
                    }

                    function frame(now) {
                        ctx.clearRect(0, 0, W, H);
                        ctx.globalCompositeOperation = 'lighter';

                        if (phase === 1) {
                            /* a spark circles the seal ~1.15 turns, laying glitter */
                            var k = Math.min((now - t0) / TRACE_MS, 1);
                            var e = 1 - Math.pow(1 - k, 2);
                            var ang = -Math.PI / 2 + e * Math.PI * 2 * 1.15;
                            var rr = sr * 1.04;
                            var hx = cx + Math.cos(ang) * rr, hy = cy + Math.sin(ang) * rr;
                            emit(hx, hy, 3.5, 16, 1000, 0.035);
                            glow(hx, hy, 0, sr * 0.5, 0.8);
                            star(hx, hy, 3.2, 1, '255,250,230');
                            /* the seal's rim warms as the trace closes */
                            glow(cx, cy, sr * 0.85, sr * 1.35, 0.38 * e);
                        }

                        if (phase === 2) {
                            var rt = now - ringT0;
                            var grow = 1 - Math.pow(1 - Math.min(rt / 1500, 1), 3);
                            var Rmax = Math.min(W * 0.44, H * 0.3, sr * 3.4);
                            var R = sr * 1.08 + (Rmax - sr * 1.08) * grow;
                            /* fade out as the flap carries the seal up and out of the ring */
                            if (!fadeT0 && sealScreenY() <= cy - R * 0.78) fadeT0 = now;
                            var gone = fadeT0 ? Math.min((now - fadeT0) / RING_FADE_MS, 1) : 0;
                            if (gone >= 1) { ring = []; }
                            var appear = Math.min(rt / 350, 1) * (1 - gone * gone * (3 - 2 * gone));
                            /* warm halo along the ring and a soft light at the seal */
                            glow(cx, cy, R * 0.7, R * 1.3, 0.32 * appear);
                            glow(cx, cy, 0, sr * 1.6, 0.10 * appear);
                            for (var j = 0; j < ring.length; j++) {
                                var q = ring[j];
                                q.a += q.drift * 16;
                                var rad = R * (1 + q.off * (0.35 + 0.65 * grow));
                                var tw = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.004 * q.sp + q.tw));
                                star(cx + Math.cos(q.a) * rad, cy + Math.sin(q.a) * rad, q.s, tw * appear, q.c);
                            }
                            /* a few grains lift off the ring and drift up */
                            for (var lift = 0; lift < (fadeT0 ? 0 : 2); lift++) {
                                var aa = Math.random() * 6.2832;
                                emit(cx + Math.cos(aa) * R, cy + Math.sin(aa) * R, 4, 2, 1400, 0.025);
                            }
                        }

                        /* loose glitter: fades, twinkles, floats */
                        for (var i = parts.length - 1; i >= 0; i--) {
                            var p = parts[i];
                            var age = (now - p.born) / p.life;
                            if (age >= 1) { parts.splice(i, 1); continue; }
                            p.x += p.vx * 16; p.y += p.vy * 16;
                            var al = (1 - age) * (0.55 + 0.45 * Math.abs(Math.sin(now * 0.012 + p.tw)));
                            star(p.x, p.y, p.s, al, p.c);
                        }

                        ctx.globalCompositeOperation = 'source-over';
                        raf = requestAnimationFrame(frame);
                    }

                    window.addEventListener('resize', function() { if (phase) measure(); });

                    return {
                        trace: function() {
                            measure();
                            phase = 1; t0 = performance.now();
                            cancelAnimationFrame(raf);
                            raf = requestAnimationFrame(frame);
                        },
                        bloom: function() {
                            if (!phase) measure();
                            buildRing();
                            /* a burst off the seal as the ring lets go */
                            for (var b = 0; b < 40; b++) {
                                var a = Math.random() * 6.2832;
                                emit(cx + Math.cos(a) * sr, cy + Math.sin(a) * sr, 2, 1, 1100, 0.09);
                            }
                            phase = 2; ringT0 = performance.now();
                            if (!raf) raf = requestAnimationFrame(frame);
                        },
                        fadeOut: function() {
                            cv.classList.add('is-gone');
                            setTimeout(function() {
                                cancelAnimationFrame(raf);
                                cv.style.display = 'none';
                                parts = []; ring = [];
                            }, 1500);
                        }
                    };
                })();

                var tapped = false;
                function openEnvelope() {
                    if (tapped) return;
                    tapped = true;
                    /* music has to start inside the tap itself */
                    audio.volume = 1;
                    var ap0 = audio.play();
                    if (ap0 && ap0.catch) ap0.catch(function() {});
                    fadePrompt();
                    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    if (!sparkle || reduce) { startVideo(); return; }
                    sparkle.trace();
                    setTimeout(function() {
                        sparkle.bloom();
                        startVideo();
                    }, TRACE_MS);
                }

                function startVideo() {
                    if (done)
                        return;
                    done = true;

                    /* 1. Raise the video layer to full opacity FIRST. It sits
                          behind the overlay, so nothing visibly changes yet —
                          but the screen is now covered by an opaque layer that
                          will still be there after the overlay goes. */
                    videoWrap.classList.add('wei-video-in');

                    /* 2. Let the "Tap to open" prompt leave on its own. The
                          picture behind it is identical in both layers, so the
                          prompt is the ONLY thing that visibly changes at the
                          swap — it has to fade, or it would blink out. */
                    fadePrompt();

                    /* 3. Start the film and the music together. */
                    var vp = video.play();
                    if (vp && vp.catch)
                        vp.catch(function() {});

                    if (audio.paused) {
                        var ap = audio.play();
                        if (ap && ap.catch)
                            ap.catch(function() {});
                    }

                    /* 4. Cut to the film only once BOTH are true: a real frame
                          has painted, and the prompt has finished fading. */
                    var painted = false, promptGone = false;
                    function cutWhenReady() {
                        if (painted && promptGone) dissolveOverlay();
                    }
                    whenVideoPainted(function() { painted = true; cutWhenReady(); });
                    setTimeout(function() { promptGone = true; cutWhenReady(); },
                               PROMPT_FADE_MS + 20);
                }

                function fadePrompt() {
                    if (!tapWrap) return;
                    /* the entrance keyframes hold opacity at 1 via fill-mode and
                       would out-rank an inline style, so clear them first */
                    tapWrap.style.animation = 'none';
                    tapWrap.style.transition = 'opacity ' + PROMPT_FADE_MS + 'ms ease';
                    void tapWrap.offsetWidth;   /* commit the reset before transitioning */
                    tapWrap.style.opacity = '0';
                }

                function whenVideoPainted(cb) {
                    var fired = false;
                    function go() {
                        if (fired) return;
                        fired = true;
                        cb();
                    }
                    if (typeof video.requestVideoFrameCallback === 'function') {
                        try { video.requestVideoFrameCallback(go); } catch (err) {}
                    }
                    video.addEventListener('playing', go, { once: true });
                    video.addEventListener('timeupdate', go, { once: true });
                    /* safety net: never leave the guest stuck on the envelope */
                    setTimeout(go, 1200);
                }

                function dissolveOverlay() {
                    overlay.style.opacity = '0';
                    overlay.style.pointerEvents = 'none';
                    setTimeout(function() {
                        overlay.style.display = 'none';
                    }, OVERLAY_FADE_MS + 100);
                }

                function fadeBars(ms) {
                    var from = [90, 19, 34], to = [249, 240, 224];
                    var meta = document.querySelector('meta[name="theme-color"]');
                    var root = document.documentElement, t0 = performance.now();
                    window.ssBarsFading = true;
                    root.classList.add('ss-open');
                    /* follow the film's own opacity frame by frame, so the bars
                       are exactly as far from maroon as the envelope is faded */
                    function step(now) {
                        var op = parseFloat(getComputedStyle(videoWrap).opacity);
                        if (isNaN(op)) op = 1 - Math.min((now - t0) / ms, 1);
                        var e = 1 - op;
                        var k = (now - t0 > ms + 300) ? 1 : (op <= 0.003 ? 1 : 0);
                        if (k === 1) e = 1;
                        var c = 'rgb(' + from.map(function(f, i) { return Math.round(f + (to[i] - f) * e); }).join(',') + ')';
                        root.style.backgroundColor = c;
                        document.body.style.backgroundColor = c;
                        if (meta) meta.setAttribute('content', c);
                        if (k < 1) { requestAnimationFrame(step); return; }
                        window.ssBarsFading = false;
                        if (window.ssPaintBars) window.ssPaintBars();
                    }
                    requestAnimationFrame(step);
                }

                function endSequence() {
                    document.body.classList.add('wei-revealed');
                    /* Let the opening film finish before starting downloads for
                       the rest of the page, so media does not compete with it. */
                    if (window.ssMedia) window.ssMedia.release();
                    /* the browser bars leave the envelope's maroon WITH the film.
                       iOS Safari tints its bars from a fixed layer at the screen's
                       edge, so the film's layer stops being fixed now (same place
                       on screen, nothing moves) and the bars read the page colour,
                       which is stepped maroon -> ivory over the film's 1.4s fade. */
                    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
                    videoWrap.style.position = 'absolute';
                    videoWrap.style.top = y + 'px';
                    videoWrap.style.bottom = 'auto';
                    videoWrap.style.height = (window.CSS && CSS.supports('height', '100lvh')) ? '100lvh' : window.innerHeight + 'px';
                    fadeBars(1400);
                    /* if we got here via a video error the overlay may still be
                       up — clear it, or it would strand the guest on a dead frame */
                    dissolveOverlay();
                    // Fade out video
                    videoWrap.classList.remove('wei-video-in');
                    videoWrap.classList.add('wei-video-out');
                    setTimeout(function() {
                        videoWrap.style.display = 'none';
                    }, 1400);

                    if (sparkle) sparkle.fadeOut();

                    // Show floating audio button
                    audioBtn.style.visibility = 'visible';
                    audioBtn.style.opacity = '1';
                }

                // Tap/click envelope to begin
                overlay.addEventListener('click', openEnvelope);
                overlay.addEventListener('touchstart', openEnvelope, {
                    passive: true
                });

                // Fade video 0.8s before end
                video.addEventListener('timeupdate', function() {
                    if (video.duration && video.currentTime >= video.duration - 0.8 && !video.dataset.fading) {
                        video.dataset.fading = '1';
                        endSequence();
                    }
                });

                // Audio button toggle
                audioBtn.addEventListener('click', function() {
                    if (audio.paused) {
                        audio.play();
                        iconPlay.style.display = 'none';
                        iconPause.style.display = 'block';
                        audioBtn.setAttribute('aria-label', 'Turn music off');
                    } else {
                        audio.pause();
                        iconPlay.style.display = 'block';
                        iconPause.style.display = 'none';
                        audioBtn.setAttribute('aria-label', 'Turn music on');
                    }
                });

                audioBtn.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); audioBtn.click(); }
                });

                video.addEventListener('error', endSequence);
                setTimeout(function() { document.body.classList.add('wei-revealed'); document.documentElement.classList.add('ss-open'); if (window.ssPaintBars) window.ssPaintBars(); }, 30000);
            }
            )();
