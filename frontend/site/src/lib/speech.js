import { store } from '../data/store.js';
import { translate } from '../i18n.js';
import { formatDate, formatTime, groupHours } from './hours.js';

// What the Listen button reads for each tab
export async function speechText(tab, lang) {
  const t = (key) => translate(lang, key);
  const name = store.name[lang];

  if (tab === 'stock') {
    const { medicines, updatedAt } = await import('../data/stock.js');
    const list = ['in', 'low', 'out'].flatMap((status) => {
      const names = medicines.filter((m) => m.status === status).slice(0, 15).map((m) => m.brand);
      return names.length ? [`${t(`badge_${status}`)}: ${names.join(', ')}`] : [];
    });
    return [name, `${t('updated')} ${formatDate(updatedAt).date}`, ...list].join('. ');
  }

  if (tab === 'contact') {
    const hours = groupHours(store.hours, lang)
      .map((g) => `${g.label}, ${g.slot ? g.slot.map(formatTime).join(' – ') : t('closed')}`);
    return [name, `${t('fullAddress')}: ${store.address[lang]}`, `${t('phone')}: ${store.phone.display}`, t('hoursHeadingShort'), ...hours].join('. ');
  }

  return [
    name,
    `${t('licenceNo')} ${store.licenceNo}`,
    `${t('holderShort')} ${store.licenceHolder[lang]}`,
    `${t('premises')}: ${store.address[lang]}`,
    `${t('pharmacistHeadingShort')}: ${store.pharmacist.name[lang]}`,
    `${t('regNoShort')} ${store.pharmacist.regNo}`,
    t('scheduleNote'),
  ].join('. ');
}
