'use strict';
// WALROSS WALD – InventorySystem: Gegenstände mit Anzahl, Dokumente zum Nachlesen, Anzeige (Tab), Hotbar.
(function () {
  const K = KG;
  const NAMES = {
    flash: 'Taschenlampe', battery: 'Batterie', ofuda: 'Ofuda (Schutzsiegel)', key_tech: 'Technikschlüssel', key_office: 'Büroschlüssel', key_storage: 'Lagerschlüssel', matches: 'Streichhölzer',
    fuse: 'Sicherung', key_okami: 'Schlüssel der Okami', bell: 'Tempelglocke', mirror: 'Bronzespiegel', rice: 'Reisschale', incense: 'Räucherstäbchen', key_well: 'Brunnenschlüssel', crowbar: 'Brecheisen'
  };
  const ICONS = { flash: '🔦', battery: '🔋', ofuda: '📜', key_tech: '🗝️', key_office: '🗝️', key_storage: '🗝️', matches: '🔥', fuse: '🧯', key_okami: '🗝️', bell: '🔔', mirror: '🪞', rice: '🍚', incense: '🪔', key_well: '🗝️', crowbar: '🔧' };
  const DESC = {
    flash: 'Alte Taschenlampe vom Empfang. F zum Ein-/Ausschalten.', battery: 'Wird automatisch eingesetzt (+35 % Akku).', ofuda: 'Papiersiegel mit roter Schrift. Brechen den Bann versiegelter Türen.',
    key_tech: 'Öffnet den Technikraum (Sicherungskasten).', key_office: 'Öffnet das Büro der Rezeption.', key_storage: 'Öffnet das Vorratslager.', matches: 'Damit lassen sich Steinlaternen entzünden.', fuse: 'Passt in den Sicherungskasten.',
    key_okami: 'Gehörte der Wirtin. Öffnet ihr Zimmer.', bell: 'Opfergabe für den Schrein.', mirror: 'Opfergabe für den Schrein.', rice: 'Opfergabe für den Schrein.', incense: 'Opfergabe für den Schrein.', key_well: 'Öffnet das Gitter am alten Brunnen.', crowbar: 'Bricht vernagelte Bretter auf.'
  };
  const Inv = { items: {}, docs: [], NAMES, ICONS, DESC };
  K.Inv = Inv;
  Inv.reset = () => { Inv.items = {}; Inv.docs = []; Inv.render(); };
  Inv.add = (id, n) => { Inv.items[id] = (Inv.items[id] || 0) + (n || 1); Inv.render(); };
  Inv.has = (id, n) => (Inv.items[id] || 0) >= (n || 1);
  Inv.count = (id) => Inv.items[id] || 0;
  Inv.remove = (id, n) => { Inv.items[id] = Math.max(0, (Inv.items[id] || 0) - (n || 1)); if (!Inv.items[id]) delete Inv.items[id]; Inv.render(); };
  Inv.addDoc = (doc) => { if (!Inv.docs.find((d) => d.id === doc.id)) Inv.docs.push(doc); Inv.render(); };
  Inv.render = () => {
    const hb = K.$('hotbar'); if (hb) hb.innerHTML = Object.keys(Inv.items).filter((k) => k !== 'battery').map((k) => `<span title="${NAMES[k] || k}">${ICONS[k] || '•'}${Inv.items[k] > 1 ? '<b>' + Inv.items[k] + '</b>' : ''}</span>`).join('');
    const el = K.$('invList'); if (!el) return;
    el.innerHTML = Object.keys(Inv.items).length ? Object.keys(Inv.items).map((k) => `<div class="it"><div class="ic">${ICONS[k] || '•'}</div><div><b>${NAMES[k] || k}${Inv.items[k] > 1 ? ' ×' + Inv.items[k] : ''}</b><small>${DESC[k] || ''}</small></div></div>`).join('') : '<p class="dim">Noch nichts gefunden.</p>';
    const dl = K.$('docList'); if (dl) { dl.innerHTML = Inv.docs.length ? Inv.docs.map((d, i) => `<button class="doc" data-i="${i}">📄 ${d.title}</button>`).join('') : '<p class="dim">Keine Dokumente.</p>'; dl.querySelectorAll('button').forEach((b) => b.onclick = () => K.UI.readDoc(Inv.docs[+b.dataset.i])); }
  };
  Inv.save = () => ({ items: Inv.items, docs: Inv.docs.map((d) => d.id) });
  Inv.load = (s, allDocs) => { Inv.items = Object.assign({}, s.items || {}); Inv.docs = (s.docs || []).map((id) => allDocs[id]).filter(Boolean); Inv.render(); };
})();
