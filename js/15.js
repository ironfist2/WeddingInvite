(function() {
                var section = document.getElementById('ssRsvp');
                var form = document.getElementById('ssRsvpForm');
                var done = document.getElementById('ssRsvpDone');
                if (!section || !form) return;

                /* card lifts in on scroll */
                if ('IntersectionObserver' in window) {
                    var io = new IntersectionObserver(function(entries) {
                        if (!entries[0].isIntersecting) return;
                        section.classList.add('is-in');
                        io.disconnect();
                    }, { threshold: 0.2 });
                    io.observe(section);
                } else {
                    section.classList.add('is-in');
                }

                var guestField = form.querySelector('#ssRsGuestField');
                var guestVal   = form.querySelector('#ssRsGuests');
                var countEl    = form.querySelector('#ssRsCount');
                var minusBtn   = form.querySelector('#ssRsMinus');
                var plusBtn    = form.querySelector('#ssRsPlus');
                var yesRadio   = form.querySelector('#ssRsYes');
                var noRadio    = form.querySelector('#ssRsNo');
                var MIN = 1, MAX = 10;

                function flag(el) {
                    el.focus();
                    el.style.borderBottomColor = 'rgba(166,125,43,0.9)';
                }

                /* ---- guest-count stepper ---- */
                function renderCount() {
                    var n = parseInt(guestVal.value, 10) || MIN;
                    countEl.textContent = n;
                    minusBtn.disabled = n <= MIN;
                    plusBtn.disabled = n >= MAX;
                }
                function bump(d) {
                    var n = Math.min(MAX, Math.max(MIN, (parseInt(guestVal.value, 10) || MIN) + d));
                    guestVal.value = n;
                    renderCount();
                }
                minusBtn.addEventListener('click', function() { bump(-1); });
                plusBtn.addEventListener('click', function() { bump(1); });
                renderCount();

                /* ---- reveal the count only when they accept ---- */
                function syncGuests() {
                    var accepting = yesRadio.checked;
                    guestField.classList.toggle('is-open', accepting);
                    guestField.setAttribute('aria-hidden', accepting ? 'false' : 'true');
                }
                yesRadio.addEventListener('change', syncGuests);
                noRadio.addEventListener('change', syncGuests);

                form.addEventListener('submit', function(e) {
                    e.preventDefault();
                    var name = form.querySelector('#ssRsName');
                    if (!name.value.trim()) { flag(name); return; }
                    var attendEl = form.querySelector('input[name="attending"]:checked');
                    if (!attendEl) {
                        var pill = form.querySelector('.ss-rs-choice label');
                        if (pill) pill.style.borderColor = 'rgba(166,125,43,0.9)';
                        return;
                    }

                    var accepting = attendEl.value === 'yes';
                    var reply = {
                        name: name.value.trim(),
                        attending: attendEl.value,
                        guests: accepting ? guestVal.value : '0',
                        wishes: (form.querySelector('#ssRsWish') || { value: '' }).value.trim()
                    };

                    /* wa.me requires an international number with digits only. */
                    var sideMeta = document.querySelector('meta[name="invite-side"]');
                    var side = sideMeta ? sideMeta.content : 'bride';
                    var whatsappNumbers = (window.WEDDING_INVITE_CONFIG || {}).whatsappNumbers || {};
                    var WHATSAPP_NUMBER = whatsappNumbers[side] || '';
                    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
                        window.alert('The WhatsApp RSVP number for the ' + side + '-side invitation has not been configured yet.');
                        return;
                    }
                    var message = [
                        'Wedding RSVP — Prakhar & Arunima',
                        '',
                        'Name: ' + reply.name,
                        'Attendance: ' + (accepting ? 'Joyfully accept' : 'Regretfully decline'),
                        'Guests: ' + reply.guests,
                        'Warm wishes: ' + (reply.wishes || 'None')
                    ].join('\n');
                    var whatsappUrl = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);

                    var finish = function() {
                        section.classList.add('is-sent');
                        if (done) done.focus && done.focus();
                    };

                    var whatsappLink = document.createElement('a');
                    whatsappLink.href = whatsappUrl;
                    whatsappLink.target = '_blank';
                    whatsappLink.rel = 'noopener noreferrer';
                    document.body.appendChild(whatsappLink);
                    whatsappLink.click();
                    whatsappLink.remove();
                    finish();
                });
            })();
