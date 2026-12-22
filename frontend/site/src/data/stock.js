// The shop's medicine list, from <shop id>-stock.json on the CDN.
// Only the Stock tab and the Listen button import this file, so the list
// is downloaded when it is needed (or when the phone is idle), not on first load.
import { cdnFile } from '../lib/cdn.js';

const file = await cdnFile('stock');

// null = the owner has not saved a list yet
export const updatedAt = file?.updatedAt ?? null;
export const medicines = file?.medicines ?? [];
