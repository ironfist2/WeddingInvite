document.addEventListener('DOMContentLoaded', function() {
                var els = document.querySelectorAll('.ss-x-fade');
                if (!els.length) return;
                if (!('IntersectionObserver' in window)) {
                    Array.prototype.forEach.call(els, function(el) { el.classList.add('ss-in-view'); });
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
                Array.prototype.forEach.call(els, function(el) { io.observe(el); });
            });
