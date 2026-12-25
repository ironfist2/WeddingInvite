(function() {
                var el = document.getElementById('ssFamily');
                if (!el) return;
                if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
                var io = new IntersectionObserver(function(entries) {
                    if (!entries[0].isIntersecting) return;
                    el.classList.add('is-in');
                    io.disconnect();
                }, { threshold: 0.12 });
                io.observe(el);
            })();
