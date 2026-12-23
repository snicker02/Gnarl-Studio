/* Gnarl Studio on snicker-kit, the shared snicker02 desktop controls (its own copy in kit/, with the Simple / My setup / Full setups). Each tab pane becomes
   a kit section: a floating palette on desktop, a tab on phones. The kit turns their sliders, toggles and lists into
   compact fields that drive the original inputs; the ⟲ reset buttons sit inside the fields.
   MIT License, Copyright (c) 2026 Brad Stefanov (snicker02) */
const $ = (id) => document.getElementById(id);
// shared by the kit glue files: fit a rendered canvas to the size picked in the kit's Export panel and save it
function skFit(src, w, h, smooth) {
  if (src.width === w && src.height === h) return src;
  let cur = src, cw = src.width, ch = src.height;
  if (smooth !== false) {
    while (cw / 2 >= w && ch / 2 >= h) {
      const t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height);
      cur = t; cw = t.width; ch = t.height;
    }
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = smooth !== false; g.imageSmoothingQuality = 'high';
  g.drawImage(cur, 0, 0, w, h);
  return out;
}
function skSave(canvas, o, base) {
  return new Promise((res, rej) => canvas.toBlob((b) => {
    if (!b) { rej(new Error('encode failed')); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = base + '.' + o.ext;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); res();
  }, o.mime, o.quality));
}

function start() {
  if (!window.SnickerKit) return;   // no kit (offline / standalone file): the original sidebar stays
  const G = window.gnarlKit;
  const park = document.createElement('div'); park.hidden = true; document.body.append(park);
  park.append($('bSnap'), $('bHQ'), $('bRand'));
  const ICONS = { shape: 'shape', light: 'light', color: 'color', camera: 'camera', render: 'render', presets: 'preset' };
  const tabs = [...document.querySelectorAll('#ui .tabs .tab')];
  const sections = tabs.map((b) => {
    const pane = document.querySelector('#ui .pane[data-pane="' + b.dataset.tab + '"]');
    pane.classList.add('on');
    return { id: 'gn-' + b.dataset.tab, title: b.textContent, icon: ICONS[b.dataset.tab] || 'dot', el: pane };
  });
  sections[sections.length - 1].el.append($('credit'));
  const pic = G.pic, B = pic.btn, on = 'On the picture', TOP = 'Top bar';
  // the pictures of looks and the mutation grid, for Full too
  const row = document.createElement('div'); row.className = 'row files'; row.dataset.item = 'looks.buttons'; row.dataset.itemLabel = 'Looks as pictures, Mutation grid';
  for (const [t, fn] of [['Looks as pictures…', () => pic.openLooks()], ['Mutation grid…', () => pic.openGrid(false)]]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.addEventListener('click', fn); row.append(b); }
  document.querySelector('#ui .pane[data-pane="presets"]').prepend(row);
  const levels = {
    simple: ['top.undo', 'top.export', 'bar.looks', 'bar.more', 'bar.evolve', 'bar.surprise', 'bar.play', 'bar.view'],
    labels: { export: 'Save' },
    save: async () => { const [w, h] = (() => { const z = G.size(), k = 2560 / Math.max(z.w, z.h), m = G.maxDim() / Math.max(z.w, z.h), q = Math.min(k, m); return [Math.round(z.w * q), Math.round(z.h * q)]; })(); kit.toast('Saving…');
      try { await skSave(await G.exportCanvas(w, h), { ext: 'png', mime: 'image/png' }, 'gnarl'); kit.toast('Saved ' + w + ' × ' + h); } catch (e) { kit.toast('Saving did not work: ' + e.message); } },
    items: [
      { id: 'bar.looks', label: 'Looks', group: on, tip: 'Every look as a picture', els: [B.looks] },
      { id: 'bar.more', label: 'More like this', group: on, tip: 'Eight variations to pick from', els: [B.more] },
      { id: 'bar.evolve', label: 'Evolve', group: on, tip: 'Change it a little', els: [B.evolve] },
      { id: 'bar.surprise', label: 'Surprise me', group: on, tip: 'A brand-new look', els: [B.surprise] },
      { id: 'bar.play', label: 'Pause', group: on, tip: 'Stop or start the movement', els: [B.play] },
      { id: 'bar.view', label: 'Reset view', group: on, tip: 'Shows once you have moved', els: [B.view] },
      { id: 'hud', label: 'Name, size and samples', group: on, tip: 'In the corner', els: [$('hud')] },
      { id: 'top.play', label: 'Pause', group: TOP, els: [$('bPlay')] }, { id: 'top.cam', label: 'Camera', group: TOP, tip: 'Reset the camera', els: [$('bCam')] },
      { id: 'top.rec', label: 'Record', group: TOP, tip: 'Records the view live (WebM)', els: [$('bRec')] }, { id: 'top.video', label: 'Video', group: TOP, tip: 'Renders an MP4', els: [$('bVid')] }
    ],
    note: false   // every look sets dozens of values: "hidden in use" would always be on
  };
  const kit = window.SnickerKit.create({
    app: 'Gnarl Studio', version: '2.1.0', levels, state: G.state,
    viewer: $('stage'),
    sections,
    presets: false,
    accessory: '.rst',
    actions: {
      open: () => G.pickImage(),
      random: () => $('bRand').click(),
      reset: () => { if (confirm('Start again from the opening look?')) G.reset(); },
      shelf: window.SnickerShelf ? () => $('bShelf').click() : null
    },
    export: {
      formats: ['png', 'jpg', 'webp'], maxSize: G.maxDim(),
      source: () => { const z = G.size(); return [z.w, z.h]; },
      run: async (o) => {
        try { const c = await G.exportCanvas(o.w, o.h); await skSave(skFit(c, o.w, o.h), o, 'gnarl'); kit.toast('Saved ' + o.w + ' × ' + o.h); }
        catch (e) { kit.toast('Export failed: ' + e.message); }
      }
    },
    keys: [['Drag', 'Orbit'], ['Shift-drag / right-drag', 'Pan'], ['Scroll / pinch', 'Dolly'], ['Two fingers', 'Pan']],
    about: 'Solid 3D gnarls, mandalas and eye vortices, raymarched from JWildfire-style variations. Export renders in tiles with the Render section\'s march steps and anti-alias. Random reseeds. Video renders a deterministic MP4/WebM. Created with help from Claude AI.'
  });
  window.__kit = kit;
  ['bPlay', 'bCam', 'bRec', 'bVid'].forEach((id) => kit.addTop($(id)));
  $('app').style.display = 'none';
}
(function wait(n) { if (window.gnarlKit || n > 400) start(); else setTimeout(() => wait(n + 1), 25); })(0);
