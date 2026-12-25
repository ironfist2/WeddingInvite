/* hero scene: twinkles over the painted stars, and keep the trees in
               view on narrow phones where the scene is cropped at the sides */
            (function() {
                var stars = document.getElementById('ssStars');
                var STARS = [[13.2,13],[34.2,9.7],[60.3,11.3],[72.5,8.2],[6,29.3],[31.6,33],[61.4,25.9],[91.6,31],[96.3,36.6],[84.6,43.4]];
                if (stars) STARS.forEach(function(p, i) {
                    var s = document.createElement('i');
                    s.style.left = p[0] + '%'; s.style.top = p[1] + '%';
                    s.style.animationDelay = (-i * 0.7) + 's';
                    stars.appendChild(s);
                });
                var stage = document.getElementById('ssScene');
                function fit() {
                    if (!stage) return;
                    var crop = Math.max(0, (stage.offsetWidth - window.innerWidth) / 2);
                    stage.style.setProperty('--tshift', (crop * 0.78) + 'px');
                }
                fit();
                window.addEventListener('resize', fit);
            })();
