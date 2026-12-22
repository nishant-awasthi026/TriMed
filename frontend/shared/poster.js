// The A4 counter poster (300 dpi PNG), in English and Hindi. Used by the shop website
// (site/src/lib/poster.js) and the owner dashboard (admin QR tab), so both make the same poster.
// It works with both shapes of shop details: the published file (phone: { display }) and the
// dashboard's /api/details (phone: '9839045120').

const W = 2480;
const H = 3508;
const M = 150; // page margin
const TEAL = '#005454';
const INK = '#181C1C';
const GREY = '#3E4948';
const TINT = '#CAE9E8';
const INSET = '#F1F4F3';
const HINDI = '"Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", sans-serif';
const HEAD = `Alata, ${HINDI}`;
const BODY = `"Instrument Sans", ${HINDI}`;
const MONO = `"Red Hat Mono", ${HINDI}`;

const DAYS = [['Sun', 'रवि'], ['Mon', 'सोम'], ['Tue', 'मंगल'], ['Wed', 'बुध'], ['Thu', 'गुरु'], ['Fri', 'शुक्र'], ['Sat', 'शनि']];

// Hindi text only when the owner wrote something different from the English
const hindi = (pair) => (pair?.hi && pair.hi.trim() !== pair.en?.trim() ? pair.hi.trim() : null);
const phoneText = (p) => (!p ? null : typeof p === 'string' ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p.display);
const time = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

// Neighbouring days with the same timing share a line: "Mon - Sat" (with the Hindi day names too)
function hourLines(hours) {
  const groups = [];
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const key = hours?.[d]?.join('-') ?? null;
    const last = groups.at(-1);
    if (last && last.key === key) last.to = d;
    else groups.push({ key, from: d, to: d, slot: hours?.[d] });
  }
  return groups.map((g) => {
    const all = groups.length === 1;
    const en = all ? 'Every day' : g.from === g.to ? DAYS[g.from][0] : `${DAYS[g.from][0]} – ${DAYS[g.to][0]}`;
    const hi = all ? 'रोज़' : g.from === g.to ? DAYS[g.from][1] : `${DAYS[g.from][1]} – ${DAYS[g.to][1]}`;
    return { label: `${en} · ${hi}`, value: g.slot ? `${time(g.slot[0])} – ${time(g.slot[1])}` : 'Closed · बंद' };
  });
}

// The QR comes from the CDN. Reading it as a blob keeps the canvas exportable.
async function loadImage(src) {
  const res = await fetch(src, { mode: 'cors' });
  if (!res.ok) throw new Error('QR not found');
  const url = URL.createObjectURL(await res.blob());
  const img = new Image();
  img.src = url;
  await img.decode();
  URL.revokeObjectURL(url);
  return img;
}

export async function makePoster(shop, { qr, url }) {
  await Promise.all(['400 100px Alata', '600 60px "Instrument Sans"', '500 60px "Red Hat Mono"']
    .map((f) => document.fonts.load(f).catch(() => {})));
  const qrImage = await loadImage(qr);

  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  c.textBaseline = 'alphabetic';

  // One line of text, made smaller until it fits maxW
  const text = (t, x, y, { size, font = BODY, weight = 600, color = INK, align = 'left', maxW = W - 2 * M, min = 28 }) => {
    let px = size;
    c.font = `${weight} ${px}px ${font}`;
    while (c.measureText(t).width > maxW && px > min) {
      px -= 2;
      c.font = `${weight} ${px}px ${font}`;
    }
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(t, x, y);
    return c.measureText(t).width;
  };

  // Text broken into lines by words; the last allowed line ends with "..." if there is more. Returns the next y.
  const wrap = (t, x, y, { size, lh, maxW, maxLines, font = BODY, weight = 500, color = INK }) => {
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = 'left';
    c.fillStyle = color;
    const words = t.split(/\s+/);
    let lineText = '';
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const next = lineText ? `${lineText} ${words[i]}` : words[i];
      if (c.measureText(next).width <= maxW || !lineText) { lineText = next; continue; }
      if (lines === maxLines - 1) {
        while (c.measureText(`${lineText}…`).width > maxW) lineText = lineText.slice(0, -1);
        c.fillText(`${lineText}…`, x, y + lines * lh);
        return y + (lines + 1) * lh;
      }
      c.fillText(lineText, x, y + lines * lh);
      lines++;
      lineText = words[i];
    }
    c.fillText(lineText, x, y + lines * lh);
    return y + (lines + 1) * lh;
  };

  const box = (x, y, w, h, r, fill, stroke, lw = 0) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  };

  c.fillStyle = '#FFFFFF';
  c.fillRect(0, 0, W, H);

  // Header: badge, shop name in both languages, area
  c.fillStyle = TEAL;
  c.fillRect(0, 0, W, 700);
  c.font = `600 46px ${BODY}`;
  const badge = 'Licensed Retail Pharmacy  ·  लाइसेंस प्राप्त फार्मेसी';
  const bw = c.measureText(badge).width + 100;
  box((W - bw) / 2, 96, bw, 92, 46, TINT);
  text(badge, W / 2, 158, { size: 46, color: TEAL, align: 'center' });

  const nameHi = hindi(shop.name);
  const area = [shop.area?.en, hindi(shop.area)].filter(Boolean).join('  ·  ');
  text(shop.name.en, W / 2, nameHi ? 365 : 410, { size: 150, font: HEAD, weight: 400, color: '#FFFFFF', align: 'center' });
  if (nameHi) text(nameHi, W / 2, 505, { size: 110, font: HEAD, weight: 400, color: '#FFFFFF', align: 'center' });
  if (area) text(area, W / 2, nameHi ? 615 : 555, { size: 56, weight: 500, color: 'rgba(255,255,255,0.85)', align: 'center' });

  // What scanning gives you, in both languages
  text('Scan to check our licence, pharmacist and medicine stock', W / 2, 850, { size: 70, align: 'center' });
  text('लाइसेंस, फार्मासिस्ट और दवा स्टॉक देखने के लिए स्कैन करें', W / 2, 955, { size: 70, align: 'center' });

  // QR in a teal frame, the site address under it
  const F = 940;
  const top = 1030;
  box((W - F) / 2, top, F, F, 64, '#FFFFFF', TEAL, 14);
  c.imageSmoothingEnabled = false; // keep the squares sharp
  c.drawImage(qrImage, (W - 800) / 2, top + 70, 800, 800);
  text(url.replace(/^https?:\/\//, ''), W / 2, top + F + 115, { size: 72, font: MONO, weight: 500, color: TEAL, align: 'center' });

  // The important details, two columns on a light panel
  const G = 2180;
  box(M, G, W - 2 * M, 960, 48, INSET);
  const colW = (W - 2 * M - 180) / 2;
  const x1 = M + 60;
  const x2 = M + 120 + colW;
  const label = (t, x, y) => text(t, x, y, { size: 40, weight: 600, color: GREY, maxW: colW });
  const value = (t, x, y, opts = {}) => text(t, x, y, { size: 58, maxW: colW, ...opts });
  const small = (t, x, y, opts = {}) => text(t, x, y, { size: 44, weight: 500, color: GREY, maxW: colW, ...opts });

  // row 1
  let y = G + 100;
  label('Drug Licence No. / ड्रग लाइसेंस संख्या', x1, y);
  value(shop.licenceNo, x1, y + 85, { font: MONO, weight: 500 });
  label('Licence Holder / लाइसेंस धारक', x2, y);
  value(shop.licenceHolder.en, x2, y + 85);
  if (hindi(shop.licenceHolder)) small(hindi(shop.licenceHolder), x2, y + 150);

  // row 2
  y = G + 345;
  label('Registered Pharmacist / पंजीकृत फार्मासिस्ट', x1, y);
  value(shop.pharmacist.name.en, x1, y + 85);
  small(`Reg. No. / पंजीकरण: ${shop.pharmacist.regNo}`, x1, y + 150);
  const phone = phoneText(shop.phone);
  const whatsapp = phoneText(shop.whatsapp);
  label('Phone / फ़ोन', x2, y);
  value(phone, x2, y + 85, { font: MONO, weight: 500 });
  if (whatsapp) small(`WhatsApp / व्हाट्सएप: ${whatsapp === phone ? 'same number · यही नंबर' : whatsapp}`, x2, y + 150);

  // row 3
  y = G + 600;
  label('Opening Hours / खुलने का समय', x1, y);
  hourLines(shop.hours).slice(0, 4).forEach((h, i) => {
    const ly = y + 80 + i * 62;
    small(h.label, x1, ly, { color: INK, maxW: colW * 0.55 });
    text(h.value, x1 + colW, ly, { size: 44, weight: 500, color: INK, align: 'right', maxW: colW * 0.43 });
  });
  label('Address / पता', x2, y);
  const addressHi = hindi(shop.address);
  const next = wrap(shop.address.en, x2, y + 80, { size: 44, lh: 60, maxW: colW, maxLines: addressHi ? 3 : 4 });
  if (addressHi) wrap(addressHi, x2, next + 6, { size: 42, lh: 58, maxW: colW, maxLines: 2, color: GREY });

  // Helpline and prescription rule
  const helpline = shop.helpline?.display || '1800-180-5533';
  text(`Drug Control Helpline · औषधि नियंत्रण हेल्पलाइन: ${helpline} (Toll-free · टोल-फ्री)`, W / 2, 3230, { size: 52, align: 'center' });
  text("Schedule H, H1 and X medicines are given only on a valid doctor's prescription.", W / 2, 3310, { size: 42, weight: 500, color: GREY, align: 'center' });
  text('शेड्यूल H, H1 और X दवाएं केवल डॉक्टर के वैध पर्चे पर ही दी जाती हैं।', W / 2, 3380, { size: 42, weight: 500, color: GREY, align: 'center' });

  c.fillStyle = TEAL;
  c.fillRect(0, H - 60, W, 60);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the PNG'))), 'image/png');
  });
}

// Starts the download. Returns the object URL so a page can also show the poster (press and hold to save).
export function savePoster(blob, fileName) {
  const href = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href, download: fileName }).click();
  return href;
}
