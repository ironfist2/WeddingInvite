/* ---- media gate ---------------------------------------------------
               The envelope film is the first thing a guest sees move, and on a
               slow phone connection everything else that preloads (the hero
               video, the scratch-card video) splits the bandwidth with it, so
               the film stutters on its first frames. Heavy media below the
               envelope waits here until the film is buffered, the envelope has
               opened, or 15s have passed, whichever comes first.
               ------------------------------------------------------------------ */
            window.ssMedia = {
                go: false,
                q: [],
                when: function(fn) { if (this.go) fn(); else this.q.push(fn); },
                release: function() {
                    if (this.go) return;
                    this.go = true;
                    this.q.splice(0).forEach(function(fn) { try { fn(); } catch (err) {} });
                }
            };
            setTimeout(function() { window.ssMedia.release(); }, 15000);
