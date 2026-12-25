# Arunima weds Prakhar
Static site, no build step. The bride-first invitation is served at `/`; the groom-first version is served at `/groom/` and reuses the root page and shared assets.

Preview locally with `python3 -m http.server` in this folder, then open http://localhost:8000 and http://localhost:8000/groom/.

- Text and sections: `index.html`; `/groom/` presentation: `js/groom-page.js`
- Styles: `css/`; behaviour: `js/`
- RSVP WhatsApp recipients: `js/invite-config.js`. Configure each number in international digits-only format (no `+`, spaces, or punctuation). The existing number is assigned to the groom invite; the bride number is still blank, so bride-side RSVP remains disabled until set.
- Add `video/welcome-bg.mp4`, `video/reveal-card.mp4`, `audio/peh-gaya-khalara.mp3`
- RSVP: `js/15.js` opens WhatsApp with the guest's reply prefilled. Guests must tap Send in WhatsApp.
