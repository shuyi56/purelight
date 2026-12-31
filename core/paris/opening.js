// written by opening.py: what the opening waits for, with its bytes, and what comes quietly after
const FILES = {"land.json": 111829, "height.webp": 490110, "rock.webp": 503146, "plants.bin.png": 146169, "rivers.bin.png": 199292, "site.json": 18030, "site.webp": 337018, "cut.webp": 56622, "city.webp": 306162, "city.bin.png": 5834, "lawn.webp": 1466, "grown.bin.png": 490176, "trees.bin.png": 21591, "trees.json": 1345, "bridges.json": 5279, "roofs.bin.png": 872235, "square.json": 1828, "square.webp": 26530, "walk.json": 18209, "church/church.bin.png": 11340883, "church/inside.bin.png": 10087083, "church/lustres.bin.png": 234120, "church/lit.bin.png": 343261, "church/oak.bin.png": 689616, "field.webp": 116470, "pond.json": 37147, "street.webp": 151770, "seam.webp": 416690, "sward.webp": 260174, "wear.webp": 65414, "fountain.bin.png": 486602, "twigs.bin.png": 61666, "drift.bin.png": 15395, "shade.bin.png": 115966, "steps.bin.png": 204484, "stars.bin.png": 19233, "fir.bin.png": 360777}, LATER = ["kinds-01.webp", "kinds-02.webp", "kinds-03.webp", "kinds-04.webp", "kinds-05.webp", "kinds-06.webp", "kinds-08.webp", "kinds-09.webp", "kinds-10.webp", "kinds-11.webp", "kinds-12.webp", "month-01.webp", "month-02.webp", "month-03.webp", "month-04.webp", "month-05.webp", "month-06.webp", "month-08.webp", "month-09.webp", "month-10.webp", "month-11.webp", "month-12.webp", "roots/index.json", "roots/main.bin.png", "roots/near-0.bin.png", "roots/near-1.bin.png", "roots/near-2.bin.png", "roots/near-3.bin.png", "roots/near-4.bin.png"];

// OPENING.cover(kind, title, line)  lays a cover over the page and resolves once it is seen; .say(line, share) tells how far it is; .lift() takes it away. While it lies there no picture is drawn but those asked for by .paint(draw)
// OPENING.files(list)               asks for the files at once and counts their bytes as they come: `share` of all of them
window.OPENING = (() => {
  const el = document.getElementById('cover'), title = el.querySelector('b'), line = el.querySelector('p'), bar = el.querySelector('i'), past = el.querySelector('button'); let got = 0, all = 1, told = null, since = 0, late = 0;
  const me = {
    on: true, now: false, skipped: false, get share() { return Math.min(1, got / all); },
    say(text, share) { if (text) line.textContent = text; if (share !== undefined) bar.style.transform = `scaleX(${Math.max(.01, Math.min(1, share))})`; },
    async cover(kind, head, text) { me.on = true; since = performance.now(); el.className = kind; title.textContent = head; past.hidden = true; me.say(text, 0); el.hidden = false; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 20))); el.classList.add('seen'); await new Promise(r => setTimeout(r, 260)); },
    async lift() { if (!me.on) return; clearTimeout(late); me.on = false; el.classList.remove('seen'); await new Promise(r => setTimeout(r, 450)); if (!me.on) el.hidden = true; },
    paint(draw) { me.now = true; try { draw(); } finally { me.now = false; } },
    files(list) { all = Object.values(list).reduce((a, b) => a + b, 0); self.EARLY(Object.keys(list), n => { got += n; if (told) told(); }); },
    // the first cover's own line, while the files come
    counts(upto) { told = () => { const m = v => (v / 1e6).toFixed(0); me.say(got < all * .995 ? `${m(got)} of ${m(all)} MB` : 'Setting it up', me.share * upto); }; told(); }, still() { told = null; },
    // whoever does not want to wait for Paris may have the map as soon as it stands
    offer(ms) { late = setTimeout(() => { past.hidden = false; }, ms); past.onclick = () => { me.skipped = true; me.lift(); window.FRANCE.ask(); }; } };
  return me;
})();
