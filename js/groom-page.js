(function () {
    function setMeta(doc, selector, value) {
        var element = doc.querySelector(selector);
        if (element) element.setAttribute('content', value);
    }

    function reverseOrder(doc) {
        var familyGrid = doc.querySelector('#ssFamily .ss-fm-grid');
        if (familyGrid) {
            var familyCards = familyGrid.querySelectorAll('.ss-fm-arch');
            var familyAmp = familyGrid.querySelector('.ss-fm-amp');
            if (familyCards.length === 2 && familyAmp) {
                familyGrid.replaceChildren(familyCards[1], familyAmp, familyCards[0]);
            }
        }

        var coupleSection = doc.querySelector('#ssCouple');
        if (coupleSection) {
            var coupleHeading = coupleSection.querySelector('.ss-x-head');
            var coupleCards = coupleSection.querySelectorAll('.ss-cp-card');
            var coupleAmp = coupleSection.querySelector('.ss-cp-amp');
            if (coupleHeading && coupleCards.length === 2 && coupleAmp) {
                coupleSection.replaceChildren(coupleHeading, coupleCards[1], coupleAmp, coupleCards[0]);
            }
        }
    }

    fetch('../index.html')
        .then(function (response) {
            if (!response.ok) throw new Error('Could not load the shared invitation page.');
            return response.text();
        })
        .then(function (html) {
            var invite = new DOMParser().parseFromString(html, 'text/html');
            var canonicalUrl = new URL('./', window.location.href).href;
            var rootUrl = new URL('../', canonicalUrl).href;
            var base = invite.createElement('base');
            base.href = rootUrl;
            invite.head.prepend(base);

            invite.title = 'Prakhar weds Arunima';
            var description = 'Join us to celebrate the wedding of Prakhar & Arunima · 21 & 22 February 2027 · Hotel BP Emerald, Mathura.';
            var imageUrl = new URL('image/og-image.png?v=1', rootUrl).href;
            var canonical = invite.querySelector('link[rel="canonical"]');
            if (canonical) canonical.href = canonicalUrl;
            setMeta(invite, 'meta[name="description"]', description);
            setMeta(invite, 'meta[name="invite-side"]', 'groom');
            setMeta(invite, 'meta[name="invite-couple-names"]', 'Prakhar and Arunima');
            setMeta(invite, 'meta[property="og:url"]', canonicalUrl);
            setMeta(invite, 'meta[property="og:site_name"]', 'Prakhar weds Arunima');
            setMeta(invite, 'meta[property="og:title"]', 'Prakhar & Arunima — Wedding Invitation');
            setMeta(invite, 'meta[property="og:description"]', description);
            setMeta(invite, 'meta[property="og:image"]', imageUrl);
            setMeta(invite, 'meta[name="twitter:title"]', 'Prakhar & Arunima — Wedding Invitation');
            setMeta(invite, 'meta[name="twitter:description"]', description);
            setMeta(invite, 'meta[name="twitter:image"]', imageUrl);

            var manifest = invite.querySelector('link[rel="manifest"]');
            if (manifest) manifest.href = 'image/groom.webmanifest?v=1';

            var heroNames = invite.querySelector('#ssHero .ss-hero-names .ss-atom');
            if (heroNames) heroNames.innerHTML = 'Prakhar <br><br>Arunima';
            var heroLogo = invite.querySelector('#ssHero .ss-hero-logo');
            if (heroLogo) heroLogo.alt = 'Prakhar & Arunima wedding monogram';
            var coupleHeading = invite.querySelector('#ssCouple .ss-x-l2');
            if (coupleHeading) coupleHeading.textContent = 'The Groom & Bride';
            var footerNames = invite.querySelector('#ssFooter .ss-ft-names');
            if (footerNames) footerNames.innerHTML = 'Prakhar <b>&amp;</b> Arunima';
            var footerLogo = invite.querySelector('#ssFooter .ss-ft-logo');
            if (footerLogo) footerLogo.alt = 'Prakhar & Arunima wedding monogram';
            invite.querySelectorAll('#ssGallery img').forEach(function (image) {
                image.alt = 'Prakhar and Arunima';
            });
            reverseOrder(invite);

            var wishBlocks = invite.querySelectorAll('#ssWishes .ss-ws-block');
            wishBlocks.forEach(function (block) {
                var kicker = block.querySelector('.ss-x-kicker');
                if (!kicker) return;

                var kickerText = kicker.textContent.trim().toLowerCase();
                if (kickerText === 'with best compliments from') {
                    var followingOrn = block.nextElementSibling;
                    block.remove();
                    if (followingOrn && followingOrn.classList.contains('ss-ws-orn')) {
                        followingOrn.remove();
                    }
                } else if (kickerText === 'awaiting to welcome') {
                    var awaitingName = block.querySelector('.ss-x-body');
                    if (awaitingName) awaitingName.textContent = 'Rajat, Ritika';
                }
            });

            var wishes = invite.querySelector('#ssWishes');
            if (wishes) {
                var wishesHead = wishes.querySelector('.ss-x-head');
                if (wishesHead) wishesHead.remove();

                var firstBlockOrn = wishes.querySelector(':scope > .ss-ws-orn');
                if (firstBlockOrn) firstBlockOrn.remove();
            }

            document.open();
            document.write('<!doctype html>\n' + invite.documentElement.outerHTML);
            document.close();
        })
        .catch(function (error) {
            document.body.textContent = 'The invitation could not be loaded. Please refresh or try again later.';
            console.error(error);
        });
})();
