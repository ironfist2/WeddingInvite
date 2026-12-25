/* one switch for every hidden event date on the page — flips the moment
               the Save-the-Date is scratched (or its reveal button is pressed) */
            (function() {
                function showDates() {
                    document.body.classList.add('ss-dates-shown');
                }
                if (window.ssDateRevealed) {
                    showDates();
                } else {
                    document.addEventListener('ss:date-revealed', showDates, { once: true });
                    /* safety net in case the event fired before this listener bound */
                    var poll = setInterval(function() {
                        if (window.ssDateRevealed) { clearInterval(poll); showDates(); }
                    }, 400);
                }
            })();
