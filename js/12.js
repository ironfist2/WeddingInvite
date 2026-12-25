(function() {
                var el = document.querySelector('#ssArrive .ss-ar-wrap');
                if (!el) return;
                if (!('IntersectionObserver' in window)) { el.classList.add('ss-in-view'); return; }
                var io = new IntersectionObserver(function(entries) {
                    entries.forEach(function(entry) {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('ss-in-view');
                            io.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.2 });
                io.observe(el);
            })();
