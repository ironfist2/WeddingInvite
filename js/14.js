(function() {
                var stage = document.getElementById('ssGalleryStage');
                if (!stage) return;

                var front = stage.querySelector('.ss-ga-card--front');
                var back = stage.querySelector('.ss-ga-card--back');

                /* the couple's favourite moments — photo + one line each.
                   Photos are /image/gallery-1 … gallery-4; edit the lines here. */
                var PHOTOS = [
                    { src: 'image/gallery-1-small.png', line: 'A twirl, a smile, and forever ahead' },
                    { src: 'image/gallery-ordinary.jpeg', line: 'Our favourite kind of ordinary' },
                ];
                var shown = 0;
                var caption = document.getElementById('ssGalleryCaption');
                function setCard(card, i) {
                    var idx = (i + PHOTOS.length) % PHOTOS.length;
                    card.setAttribute('data-photo', idx + 1);
                    card.querySelector('img').src = PHOTOS[idx].src;
                }
                function setCaption() {
                    if (caption) caption.textContent = PHOTOS[shown].line;
                }
                setCard(front, 0);
                setCard(back, 1);
                setCaption();
                var startX = 0;
                var currentX = 0;
                var startTime = 0;
                var dragging = false;
                var animating = false;

                function setDrag(x) {
                    var width = Math.max(stage.clientWidth, 1);
                    var progress = Math.min(Math.abs(x) / width, 1);
                    currentX = x;
                    front.style.setProperty('--drag-x', x + 'px');
                    front.style.setProperty('--drag-rotate', (-1.4 + (x / width) * 9) + 'deg');
                    front.style.setProperty('--drag-scale', 1 - progress * 0.08);
                    back.style.setProperty('--back-scale', 0.965 + progress * 0.035);
                    back.style.setProperty('--back-rotate', (2.6 - progress * 2.6) + 'deg');
                }

                function clearDrag() {
                    front.style.removeProperty('--drag-x');
                    front.style.removeProperty('--drag-rotate');
                    front.style.removeProperty('--drag-scale');
                    back.style.removeProperty('--back-scale');
                    back.style.removeProperty('--back-rotate');
                }

                function settleBack() {
                    front.classList.remove('is-dragging');
                    clearDrag();
                }

                function cycle(direction) {
                    if (animating) return;
                    animating = true;
                    dragging = false;
                    var outgoing = front;
                    var incoming = back;
                    var distance = Math.max(stage.clientWidth * 1.25, 520);

                    outgoing.classList.remove('is-dragging');
                    outgoing.style.setProperty('--exit-x', direction * distance + 'px');
                    outgoing.style.setProperty('--exit-rotate', direction * 11 + 'deg');
                    outgoing.classList.add('is-exiting');
                    incoming.style.removeProperty('--back-scale');
                    incoming.style.removeProperty('--back-rotate');

                    window.setTimeout(function() {
                        outgoing.classList.add('is-resetting');
                        outgoing.classList.remove('ss-ga-card--front', 'is-exiting');
                        outgoing.classList.add('ss-ga-card--back');
                        outgoing.style.removeProperty('--exit-x');
                        outgoing.style.removeProperty('--exit-rotate');

                        incoming.classList.add('is-resetting');
                        incoming.classList.remove('ss-ga-card--back');
                        incoming.classList.add('ss-ga-card--front');
                        clearDrag();

                        front = incoming;
                        back = outgoing;
                        shown = (shown + 1) % PHOTOS.length;
                        setCard(back, shown + 1);
                        setCaption();
                        stage.setAttribute('aria-label', 'Photo ' + (shown + 1) + ' of ' + PHOTOS.length + '. Swipe left or right to continue.');

                        requestAnimationFrame(function() {
                            requestAnimationFrame(function() {
                                outgoing.classList.remove('is-resetting');
                                incoming.classList.remove('is-resetting');
                                animating = false;
                            });
                        });
                    }, 730);
                }

                var swipeCue = document.getElementById('ssGallerySwipe');
                function cueDone() { if (swipeCue) swipeCue.classList.add('is-done'); }
                stage.addEventListener('keydown', cueDone, { once: true });

                stage.addEventListener('pointerdown', function(event) {
                    if (animating || event.button !== 0) return;
                    startX = event.clientX;
                    currentX = 0;
                    startTime = Date.now();
                    dragging = true;
                    front.classList.add('is-dragging');
                    stage.setPointerCapture(event.pointerId);
                });

                stage.addEventListener('pointermove', function(event) {
                    if (!dragging || animating) return;
                    setDrag(event.clientX - startX);
                });

                function finishDrag(event) {
                    if (!dragging || animating) return;
                    dragging = false;
                    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
                    var elapsed = Math.max(Date.now() - startTime, 1);
                    var velocity = currentX / elapsed;
                    var committed = Math.abs(currentX) > stage.clientWidth * 0.2 || Math.abs(velocity) > 0.55;
                    if (committed && currentX !== 0) { cueDone(); cycle(currentX < 0 ? -1 : 1); }
                    else settleBack();
                }

                stage.addEventListener('pointerup', finishDrag);
                stage.addEventListener('pointercancel', finishDrag);
                stage.addEventListener('keydown', function(event) {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                    event.preventDefault();
                    cycle(event.key === 'ArrowLeft' ? -1 : 1);
                });
            })();
