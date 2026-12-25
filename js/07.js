(function() {
                var section = document.getElementById('ssSaveDate');
                var wrap = document.getElementById('ssRevealWrap');
                var video = document.getElementById('ssRevealVideo');
                var under = wrap.querySelector('.ss-sd-under');
                var extras = wrap.querySelector('.ss-sd-extras');
                var hint = document.getElementById('ssRevealHint');
                var btn = document.getElementById('ssRevealBtn');
                if (!section || !wrap || !video) return;

                /* =============================================================
                   REVEAL TUNING — everything adjustable lives here.
                   Change these numbers, reload, swipe. Nothing below needs edits.
                   =============================================================

                   ---- 1. Match the mask to YOUR video's roll -------------------
                   VIDEO_IN / VIDEO_OUT
                       Which slice of the clip the swipe scrubs through, as a
                       fraction of its runtime. If the first 12% of the clip is a
                       static hold before the roll starts moving, set VIDEO_IN to
                       0.12 and the swipe skips it. Same idea at the tail.

                   EDGE_PATH — the timing map, and your letter-by-letter control
                       A list of [progress, edge%] keyframes:

                         progress   swipe position, 0 (start) .. 1 (done)
                         edge%      how far across the card the text is revealed
                                    up to, at that moment

                       Between keyframes the edge moves in a straight line; the
                       list must start at [0, ...] and end at [1, 100]. Rolls in
                       real footage speed up and slow down — add a keyframe
                       wherever the reveal runs early or late and pull its edge%
                       down (later) or up (earlier).

                       To tune PER LETTER: each part of the date lives at a fixed
                       band across the card —

                         "20"  ~ 22–38%     "FEB"  ~ 42–58%    "2027" ~ 58–80%
                         (turn DEBUG on: the blue line shows edge%, so you can
                          read each letter's band off your own layout precisely)

                       If "2027" appears too early, find the progress where the
                       blue line crosses ~58 and lower that keyframe's edge%, or
                       add one there. The letters reveal exactly when the edge
                       passes their band — nothing else to it.

                   ROLL_LAG
                       DEBUG red line only. EDGE_PATH is the sole authority over
                       the reveal — nothing silently overrides your keyframes.

                   WHY TEXT CAN FINISH BEFORE THE SWIPE DOES
                       Two separate causes, both worth knowing:

                       a) The mask edge is invisible except where it crosses
                          text. "13 FEB 2027" only spans about 22–80% of the
                          card, so once the edge passes 80 there is nothing left
                          to reveal — the rest of the swipe moves across blank
                          paper. Keep the last text keyframe (80) near progress
                          1.0 so the letters use the whole gesture.

                       b) THRESHOLD. Let go past it and the reveal completes
                          itself, however far along the edge actually is. Set it
                          low and guests never see the end of your path.

                   ---- 2. How the swipe itself feels ---------------------------
                   DRAG_SPAN     finger travel for a full reveal, as a multiple of
                                 card width. Lower = less swiping, faster reveal.
                   DRAG_MIN_PX   floor for the above, so tiny screens stay usable.
                   THRESHOLD     let go past this and it finishes on its own.
                   SNAP_MS       base duration of that auto-finish.
                   SNAP_EXTRA    added to SNAP_MS in proportion to distance left.
                   SKIP_AFTER_MS how long before the "Reveal the date" fallback
                                 button appears for guests who haven't managed it.

                   ---- 3. Calibrating -----------------------------------------
                   Set DEBUG to true. Two hairlines appear on the card: blue is
                   the text's reveal edge (EDGE_PATH), red is where the linear
                   ROLL_APPROX guess puts the roll — plus live numbers in the
                   console. Swipe slowly; wherever text shows ahead of the roll,
                   note the progress from the console and lower that region's
                   edge% in EDGE_PATH (or add a keyframe). Set DEBUG back to
                   false when you're happy.
                   ============================================================= */
                var CONFIG = {
                    VIDEO_IN:      0.00,
                    VIDEO_OUT:     1.00,

                    /* [progress, edge%] keyframes — the reveal's timing map.
                       The blank margins (left of ~22, right of ~80) hold no text,
                       so the edge crosses them fast; the three letter groups get
                       an even quarter of the swipe each. */
                    EDGE_PATH: [
                        [0.00, -16],
                        [0.18,  15],   /* blank left margin — still nothing showing */
                        [0.45,  35],   /* "20" appearing through here */
                        [0.70,  58],   /* "FEB" fully out */
                        [0.97,  80],   /* "2027" fully out, right at the end */
                        [1.00, 100]    /* blank right margin */
                    ],

                    /* DEBUG red line only — does not constrain the reveal */
                    ROLL_FROM:     0,
                    ROLL_TO:       120,
                    ROLL_LAG:      20,

                    /* the day + "Add to calendar" are NOT masked. They feather in
                       over this window, measured in edge% — i.e. once the date is
                       nearly out. Widen the gap for a gentler fade. */
                    EXTRAS_FROM:   60,
                    EXTRAS_TO:     82,

                    /* the flower shower on reveal — watercolour artwork, not emoji */
                    PETAL_SRC:     'image/petals.webp',
                    PETAL_MIN:     8,
                    PETAL_MAX:     16,

                    DRAG_SPAN:     0.90,
                    DRAG_MIN_PX:   220,
                    THRESHOLD:     0.90,
                    SNAP_MS:       380,
                    SNAP_EXTRA:    260,
                    SKIP_AFTER_MS: 15000,

                    DEBUG:         false
                };

                var petals = null;

                /* pull the bloom artwork into cache now — the shower fires the
                   instant the date lands, and a cold fetch would drop the first
                   few flowers */
                function warmPetals() {
                    try { (new Image()).src = CONFIG.PETAL_SRC; } catch (err) {}
                }
                if (window.ssMedia) window.ssMedia.when(warmPetals); else warmPetals();

                /* the shower layer is created lazily and lives at the end of <body> */
                function petalLayer() {
                    if (petals && petals.isConnected) return petals;
                    petals = document.getElementById('ssPetals');
                    if (!petals) {
                        petals = document.createElement('div');
                        petals.id = 'ssPetals';
                        petals.setAttribute('aria-hidden', 'true');
                        document.body.appendChild(petals);
                    }
                    return petals;
                }

                var duration = 0;
                var progress = 0;          /* 0..1 accumulated scrub position */
                var revealed = false;
                var started = false;
                var dragging = false;
                var pointerId = null;
                var startX = 0;
                var startY = 0;
                var axis = null;           /* null = undecided, 'x' = ours, 'y' = the page scrolls */
                var startProgress = 0;
                var dragDistance = 300;
                var scrubRaf = null;
                var completeRaf = null;
                var unlocked = false;

                /* the reveal is deliberately NOT persisted — every visit starts the
                   paper closed so the guest gets the moment again. Clear the key
                   older builds wrote, so anyone who already opened the invite
                   isn't left with stale state in their browser. */
                try { localStorage.removeItem('ssDateRevealed'); } catch (err) {}

                function clamp01(n) { return Math.max(0, Math.min(1, n)); }

                /* rough linear guess of the roll's leading edge — DEBUG line only.
                   It does NOT constrain the reveal: EDGE_PATH is the single
                   authority, so a keyframe you set is the edge you get. */
                function rollEdgeAt(p) {
                    return CONFIG.ROLL_FROM + (CONFIG.ROLL_TO - CONFIG.ROLL_FROM) * clamp01(p);
                }

                /* the EDGE_PATH keyframes, interpolated: straight lines between
                   neighbouring [progress, edge%] pairs */
                function edgePathAt(p) {
                    var k = CONFIG.EDGE_PATH;
                    if (p <= k[0][0]) return k[0][1];
                    for (var i = 1; i < k.length; i++) {
                        if (p <= k[i][0]) {
                            var seg = k[i][0] - k[i - 1][0] || 1;
                            var t = (p - k[i - 1][0]) / seg;
                            return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t;
                        }
                    }
                    return k[k.length - 1][1];
                }

                function dateEdgeAt(p) {
                    return Math.min(100, edgePathAt(clamp01(p)));
                }

                /* ---- keep the date behind the paper -------------------------
                   The mask used to follow the finger while the roll follows the
                   video. Scrubbing a video is a seek per frame, and a phone that
                   cannot keep up drops or coalesces them — the roll stalls, the
                   finger carries on, and the date shows over paper that has not
                   lifted yet.

                   So the mask follows the frame that is actually on screen, not
                   the finger: it can never run past the roll, and whatever is
                   left reveals itself the moment the video catches up. The guest
                   simply keeps swiping.

                   requestVideoFrameCallback reports the presented frame, which is
                   exactly the question being asked. Where it is missing, or has
                   gone quiet, a completed seek stands in for it.
                   -------------------------------------------------------------- */
                var shownTime = -1;        /* media time of the frame on screen */
                var lastFrameAt = 0;

                function stamp() {
                    return (window.performance && performance.now)
                         ? performance.now() : Date.now();
                }

                function markShown(t) {
                    if (typeof t !== 'number' || !isFinite(t)) return;
                    shownTime = t;
                    paintMask();
                }

                var hasRVFC = typeof video.requestVideoFrameCallback === 'function';
                if (hasRVFC) {
                    var onFrame = function(now, meta) {
                        lastFrameAt = stamp();
                        markShown(meta && isFinite(meta.mediaTime)
                                  ? meta.mediaTime : video.currentTime);
                        try { video.requestVideoFrameCallback(onFrame); } catch (err) {}
                    };
                    try { video.requestVideoFrameCallback(onFrame); }
                    catch (err) { hasRVFC = false; }
                }

                /* a finished seek is a weaker signal than a painted frame, so it
                   only drives the mask where rVFC is absent or has stopped */
                function onSettled() {
                    if (!hasRVFC || stamp() - lastFrameAt > 800) markShown(video.currentTime);
                }
                video.addEventListener('seeked', onSettled);
                video.addEventListener('loadeddata', onSettled);

                /* ---- when the roll cannot be scrubbed at all ----------------
                   In-app browsers (WhatsApp, Instagram) and iOS on a cellular
                   connection often refuse to decode or seek a video until it has
                   been unlocked by a real touch, and sometimes refuse outright.
                   Gating the date on a roll that will never move would leave the
                   guest swiping at a card that does nothing, so if the roll stays
                   well behind the finger for a stretch, give up on it and let the
                   swipe drive the mask directly, as it used to.
                   -------------------------------------------------------------- */
                var rollUsable = true;
                var laggingSince = 0;
                var watchTimer = null;

                function watchRoll() {
                    if (!rollUsable || revealed) return;
                    if (progress > 0.08 && progress - shownProgress() > 0.08) {
                        if (!laggingSince) {
                            laggingSince = stamp();
                        } else if (stamp() - laggingSince > 1500) {
                            rollUsable = false;
                            paintMask();
                        }
                    } else {
                        laggingSince = 0;
                    }
                }

                video.addEventListener('error', function() { rollUsable = false; paintMask(); });

                /* how far the roll has actually travelled, 0..1 */
                function shownProgress() {
                    if (!duration || shownTime < 0) return 0;
                    var span = CONFIG.VIDEO_OUT - CONFIG.VIDEO_IN || 1;
                    return clamp01((shownTime / duration - CONFIG.VIDEO_IN) / span);
                }

                function paintMask() {
                    if (revealed) return;

                    /* never ahead of the finger, never ahead of the paper —
                       unless the paper has proved it cannot move at all */
                    var edge = dateEdgeAt(rollUsable
                        ? Math.min(progress, shownProgress())
                        : progress);
                    if (under) under.style.setProperty('--ss-edge', edge + '%');

                    /* day + CTA feather in on their own window, unmasked */
                    if (extras) {
                        var span = CONFIG.EXTRAS_TO - CONFIG.EXTRAS_FROM || 1;
                        extras.style.setProperty('--extras',
                            clamp01((edge - CONFIG.EXTRAS_FROM) / span).toFixed(3));
                    }

                    if (CONFIG.DEBUG) debugPaint(progress, edge);
                }

                function applyProgress(p) {
                    progress = clamp01(p);

                    /* scrub only the slice of the clip where the roll actually moves */
                    if (duration) {
                        var span = CONFIG.VIDEO_OUT - CONFIG.VIDEO_IN;
                        video.currentTime = (CONFIG.VIDEO_IN + span * progress) * duration;
                    }

                    watchRoll();
                    paintMask();
                }

                /* ---- calibration aid: only runs while CONFIG.DEBUG is true ---- */
                var dbgMark = null, dbgRoll = null;
                function debugPaint(p, edge) {
                    if (!dbgMark) {
                        var mk = function(color, label) {
                            var d = document.createElement('div');
                            d.style.cssText = 'position:absolute;top:0;bottom:0;width:1px;z-index:9;'
                                + 'pointer-events:none;background:' + color;
                            d.title = label;
                            wrap.appendChild(d);
                            return d;
                        };
                        dbgRoll = mk('rgba(220,40,40,0.9)', 'roll edge');
                        dbgMark = mk('rgba(40,120,220,0.9)', 'mask edge');
                    }
                    dbgRoll.style.left = rollEdgeAt(p) + '%';
                    dbgMark.style.left = edge + '%';
                    console.log('progress', p.toFixed(3),
                                '| roll', rollEdgeAt(p).toFixed(1) + '%',
                                '| mask', edge.toFixed(1) + '%',
                                '| video', (video.currentTime || 0).toFixed(2) + 's');
                }

                function measure() {
                    var r = wrap.getBoundingClientRect();
                    dragDistance = Math.max(CONFIG.DRAG_MIN_PX, r.width * CONFIG.DRAG_SPAN);
                }

                function onMeta() {
                    duration = video.duration || 0;
                    measure();

                    /* rest on the configured first frame of the roll's travel,
                       not necessarily the very start of the clip */
                    var startAt = CONFIG.VIDEO_IN * duration;

                    if (revealed) {
                        video.currentTime = CONFIG.VIDEO_OUT * duration;
                        return;
                    }
                    /* never play on load: just park on the covered first frame */
                    video.pause();
                    video.currentTime = startAt;
                    applyProgress(0);
                }

                video.addEventListener('loadedmetadata', onMeta);

                /* the metadata can already be in by the time this runs (a fast
                   release, a cached file), and the event would never fire again. Without this
                   the duration stays 0, the swipe never scrubs the clip, and the
                   roll sits still — the state the stuck card was in. */
                if (video.readyState >= 1) onMeta();


                var rt;
                window.addEventListener('resize', function() {
                    if (revealed) return;
                    clearTimeout(rt);
                    rt = setTimeout(measure, 200);
                });

                function begin(e) {
                    if (revealed) return;
                    if (e.button !== undefined && e.button !== 0) return;
                    dragging = true;
                    pointerId = e.pointerId;
                    try { wrap.setPointerCapture(pointerId); } catch (err) {}
                    wrap.classList.add('ss-dragging');
                    axis = null;
                    startX = e.clientX;
                    startY = e.clientY;
                    startProgress = progress;
                    if (!started) {
                        started = true;
                        section.classList.add('ss-started');
                    }

                    /* First real touch: the one moment iOS and the in-app
                       browsers will let a video decode. Without this nudge the
                       element can stay frozen on its first frame and every seek
                       is quietly ignored. */
                    if (!unlocked) {
                        unlocked = true;
                        try {
                            if (video.readyState < 1) video.load();
                            var pr = video.play();
                            if (pr && pr.then) {
                                pr.then(function() { video.pause(); })
                                  .catch(function() {});
                            }
                        } catch (err) {}
                    }

                    /* keep nudging the watchdog even if the finger stops moving */
                    if (!watchTimer) watchTimer = setInterval(watchRoll, 250);

                    video.pause();
                }

                function move(e) {
                    if (!dragging || revealed) return;

                    var mx = e.clientX - startX;
                    var my = e.clientY - startY;

                    /* the first few pixels decide who owns the gesture */
                    if (axis === null) {
                        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
                        if (Math.abs(my) > Math.abs(mx)) {
                            /* vertical intent — hand the gesture back to the page */
                            axis = 'y';
                            dragging = false;
                            wrap.classList.remove('ss-dragging');
                            try { wrap.releasePointerCapture(pointerId); } catch (err) {}
                            return;
                        }
                        axis = 'x';
                        wrap.classList.add('ss-lockx');
                        /* re-anchor so the reveal starts here, not back at the slop */
                        startX = e.clientX;
                        startProgress = progress;
                        mx = 0;
                    }

                    if (axis !== 'x') return;
                    if (e.cancelable) e.preventDefault();
                    var dx = mx;
                    var p = startProgress + dx / dragDistance;
                    if (scrubRaf) cancelAnimationFrame(scrubRaf);
                    scrubRaf = requestAnimationFrame(function() { applyProgress(p); });
                }

                function end(e) {
                    /* give scrolling back once the finger is up */
                    setTimeout(function() { wrap.classList.remove('ss-lockx'); }, 0);
                    if (!dragging) { axis = null; return; }
                    dragging = false;
                    axis = null;
                    wrap.classList.remove('ss-dragging');
                    try { wrap.releasePointerCapture(pointerId); } catch (err) {}
                    if (!revealed && progress >= CONFIG.THRESHOLD) {
                        complete();
                    }
                }

                wrap.addEventListener('pointerdown', begin);
                wrap.addEventListener('pointermove', move);
                wrap.addEventListener('pointerup', end);
                wrap.addEventListener('pointercancel', end);
                wrap.addEventListener('dragstart', function(e) { e.preventDefault(); });
                wrap.addEventListener('selectstart', function(e) { e.preventDefault(); });

                function complete() {
                    if (revealed) return;
                    var from = progress;
                    var t0 = null;
                    var dur = CONFIG.SNAP_MS + (1 - from) * CONFIG.SNAP_EXTRA;
                    if (completeRaf) cancelAnimationFrame(completeRaf);
                    function step(now) {
                        if (t0 === null) t0 = now;
                        var t = Math.min(1, (now - t0) / dur);
                        var eased = 1 - Math.pow(1 - t, 3);
                        applyProgress(from + (1 - from) * eased);
                        if (t < 1) {
                            completeRaf = requestAnimationFrame(step);
                        } else {
                            finishReveal();
                        }
                    }
                    completeRaf = requestAnimationFrame(step);
                }

                function finishReveal() {
                    if (revealed) return;
                    revealed = true;
                    if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
                    progress = 1;
                    started = true;
                    section.classList.add('ss-started');
                    section.classList.add('ss-revealed');
                    if (under) under.style.setProperty('--ss-edge', '100%');
                    if (extras) extras.style.setProperty('--extras', '1');
                    /* window-scoped only, so it dies with the page load */
                    try { window.ssDateRevealed = true; } catch (err) {}
                    try {
                        document.dispatchEvent(new CustomEvent('ss:date-revealed'));
                    } catch (err) {}
                    shower();
                }

                setTimeout(function() {
                    if (!revealed) section.classList.add('ss-offer-skip');
                }, CONFIG.SKIP_AFTER_MS);
                if (btn) {
                    btn.addEventListener('click', function() {
                        if (revealed) return;
                        progress = Math.max(progress, CONFIG.THRESHOLD);
                        complete();
                    });
                }

                /* auto-reveal if the card has been on screen for 2s without being swiped */
                var autoTimer = null;
                function autoReveal() {
                    if (revealed) return;
                    if (dragging) { autoTimer = setTimeout(autoReveal, 1000); return; }
                    try {
                        var pr = video.play(); /* muted, so allowed without a tap */
                        if (pr && pr.then) pr.then(function() { video.pause(); complete(); }, complete);
                        else complete();
                    } catch (err) { complete(); }
                }
                if (window.IntersectionObserver) {
                    new IntersectionObserver(function(entries) {
                        clearTimeout(autoTimer);
                        if (entries[0].isIntersecting && !revealed) autoTimer = setTimeout(autoReveal, 2000);
                    }, { threshold: 0.6 }).observe(wrap);
                }

                /* ---- add to calendar: downloads a standards-compliant .ics ---- */
                var calBtn = document.getElementById('ssCalBtn');
                if (calBtn) {
                    calBtn.addEventListener('click', function() {
                        var pad = function(n) { return String(n).padStart(2, '0'); };
                        var fmt = function(d) {
                            return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate())
                                 + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z';
                        };
                        var start = new Date(2027, 1, 22, 20, 0, 0);
                        var end = new Date(2027, 1, 22, 23, 59, 0);
                        var canonicalLink = document.querySelector('link[rel="canonical"]');
                        var inviteUrl = canonicalLink && canonicalLink.href
                            ? canonicalLink.href
                            : window.location.href;
                        var coupleNamesMeta = document.querySelector('meta[name="invite-couple-names"]');
                        var coupleNames = coupleNamesMeta ? coupleNamesMeta.content : 'Prakhar and Arunima';
                        var ics = [
                            'BEGIN:VCALENDAR',
                            'VERSION:2.0',
                            'PRODID:-//Prakhar weds Arunima//Wedding//EN',
                            'CALSCALE:GREGORIAN',
                            'BEGIN:VEVENT',
                            'UID:mandapamtwo-20270222@mandapamtwo.inviainvites.com',
                            'DTSTAMP:' + fmt(new Date()),
                            'DTSTART:' + fmt(start),
                            'DTEND:' + fmt(end),
                            'SUMMARY:' + document.title,
                            'DESCRIPTION:Wedding celebrations of ' + coupleNames + '. ' + inviteUrl,
                            'LOCATION:Hotel BP Emerald\\, Mathura',
                            'BEGIN:VALARM',
                            'TRIGGER:-P1D',
                            'ACTION:DISPLAY',
                            'DESCRIPTION:' + document.title + ' - tomorrow',
                            'END:VALARM',
                            'END:VEVENT',
                            'END:VCALENDAR'
                        ].join('\r\n');
                        try {
                            var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
                            var url = URL.createObjectURL(blob);
                            var a = document.createElement('a');
                            a.href = url;
                            a.download = document.title.trim().replace(/\s+/g, '-') + '.ics';
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
                        } catch (err) {
                            window.open('data:text/calendar;charset=utf-8,' + encodeURIComponent(ics));
                        }
                    });
                }

                function shower() {
                    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                    var layer = petalLayer();
                    var count = window.innerWidth < 600 ? 26 : 40;
                    var longest = 0;

                    layer.classList.add('ss-petals-on');
                    for (var i = 0; i < count; i++) {
                        (function(i) {
                            setTimeout(function() {
                                var f = document.createElement('img');
                                f.src = CONFIG.PETAL_SRC;
                                f.alt = '';
                                f.setAttribute('aria-hidden', 'true');
                                f.draggable = false;
                                f.style.left = (Math.random() * 100) + '%';
                                f.style.width = (CONFIG.PETAL_MIN
                                    + Math.random() * (CONFIG.PETAL_MAX - CONFIG.PETAL_MIN)) + 'px';
                                f.style.opacity = 0;
                                f.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
                                f.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
                                var dur = 4.2 + Math.random() * 3.4;
                                f.style.animationDuration = dur + 's';
                                layer.appendChild(f);
                                setTimeout(function() {
                                    if (f.parentNode) f.parentNode.removeChild(f);
                                }, dur * 1000 + 400);
                            }, i * 90);
                            longest = Math.max(longest, i * 90 + 8000);
                        })(i);
                    }

                    setTimeout(function() {
                        layer.classList.remove('ss-petals-on');
                        layer.innerHTML = '';
                    }, longest + 600);
                }
            })();