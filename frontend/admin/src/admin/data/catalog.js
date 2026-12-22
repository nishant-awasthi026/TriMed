// Starter list of medicines commonly sold in UP medical stores.
// Only used to fill in composition and company while the owner types, and for
// "Start with common medicines". The owner can edit everything after adding.
// Loaded only when the add box is first used, so it costs nothing on first load.
// [brand, composition, company]; the first COMMON_COUNT are offered as the starter set.

export const COMMON_COUNT = 40;

const LIST = [
  ['Dolo 650 Tablet', 'Paracetamol 650 mg', 'Micro Labs Ltd'],
  ['Pan 40 Tablet', 'Pantoprazole 40 mg', 'Alkem Laboratories'],
  ['Pan-D Capsule', 'Pantoprazole 40 mg + Domperidone 30 mg', 'Alkem Laboratories'],
  ['Telma 40 Tablet', 'Telmisartan 40 mg', 'Glenmark Pharma'],
  ['Azithral 500 Tablet', 'Azithromycin 500 mg', 'Alembic Pharma'],
  ['Augmentin 625 Duo Tablet', 'Amoxycillin 500 mg + Clavulanic Acid 125 mg', 'GSK India'],
  ['Combiflam Tablet', 'Ibuprofen 400 mg + Paracetamol 325 mg', 'Sanofi India'],
  ['Crocin Advance Tablet', 'Paracetamol 500 mg', 'Haleon India'],
  ['Calpol 650 Tablet', 'Paracetamol 650 mg', 'GSK India'],
  ['Glycomet 500 SR Tablet', 'Metformin 500 mg SR', 'USV Pvt Ltd'],
  ['Glycomet-GP 1 Tablet', 'Glimepiride 1 mg + Metformin 500 mg SR', 'USV Pvt Ltd'],
  ['Thyronorm 50 Tablet', 'Levothyroxine 50 mcg', 'Abbott India'],
  ['Amlong 5 Tablet', 'Amlodipine 5 mg', 'Micro Labs Ltd'],
  ['Ecosprin 75 Tablet', 'Aspirin 75 mg', 'USV Pvt Ltd'],
  ['Atorva 10 Tablet', 'Atorvastatin 10 mg', 'Zydus Healthcare'],
  ['Montair LC Tablet', 'Montelukast 10 mg + Levocetirizine 5 mg', 'Cipla Ltd'],
  ['Allegra 120 Tablet', 'Fexofenadine 120 mg', 'Sanofi India'],
  ['Okacet Tablet', 'Cetirizine 10 mg', 'Cipla Ltd'],
  ['Avil 25 Tablet', 'Pheniramine 25 mg', 'Sanofi India'],
  ['Sinarest Tablet', 'Paracetamol + Phenylephrine + Chlorpheniramine', 'Centaur Pharma'],
  ['Ascoril LS Syrup', 'Ambroxol + Levosalbutamol + Guaifenesin', 'Glenmark Pharma'],
  ['Taxim-O 200 Tablet', 'Cefixime 200 mg', 'Alkem Laboratories'],
  ['Ciplox 500 Tablet', 'Ciprofloxacin 500 mg', 'Cipla Ltd'],
  ['Metrogyl 400 Tablet', 'Metronidazole 400 mg', 'J.B. Chemicals'],
  ['Norflox-TZ Tablet', 'Norfloxacin 400 mg + Tinidazole 600 mg', 'Cipla Ltd'],
  ['Ondem 4 Tablet', 'Ondansetron 4 mg', 'Alkem Laboratories'],
  ['Domstal Tablet', 'Domperidone 10 mg', 'Torrent Pharma'],
  ['Omez 20 Capsule', 'Omeprazole 20 mg', "Dr. Reddy's Laboratories"],
  ['Razo 20 Tablet', 'Rabeprazole 20 mg', "Dr. Reddy's Laboratories"],
  ['Digene Tablet', 'Antacid with Simethicone', 'Abbott India'],
  ['Meftal-Spas Tablet', 'Mefenamic Acid 250 mg + Dicyclomine 10 mg', 'Blue Cross Laboratories'],
  ['Zerodol-SP Tablet', 'Aceclofenac + Paracetamol + Serratiopeptidase', 'Ipca Laboratories'],
  ['Shelcal 500 Tablet', 'Calcium 500 mg + Vitamin D3 250 IU', 'Torrent Pharma'],
  ['Becosules Capsule', 'Vitamin B-complex with Vitamin C', 'Pfizer Ltd'],
  ['Neurobion Forte Tablet', 'Vitamin B1 + B6 + B12', 'P&G Health'],
  ['Zincovit Tablet', 'Multivitamin with Zinc', 'Apex Laboratories'],
  ['Electral Powder', 'Oral Rehydration Salts', 'FDC Ltd'],
  ['Asthalin Inhaler', 'Salbutamol 100 mcg', 'Cipla Ltd'],
  ['Betadine Ointment', 'Povidone-Iodine 5%', 'Win-Medicare'],
  ['Volini Gel', 'Diclofenac + Methyl Salicylate + Menthol', 'Sun Pharma'],
  // more, offered only while typing
  ['Pantocid 40 Tablet', 'Pantoprazole 40 mg', 'Sun Pharma'],
  ['Rosuvas 10 Tablet', 'Rosuvastatin 10 mg', 'Sun Pharma'],
  ['Storvas 10 Tablet', 'Atorvastatin 10 mg', 'Sun Pharma'],
  ['Clopilet 75 Tablet', 'Clopidogrel 75 mg', 'Sun Pharma'],
  ['Ecosprin AV 75 Capsule', 'Aspirin 75 mg + Atorvastatin 10 mg', 'USV Pvt Ltd'],
  ['Telma-H Tablet', 'Telmisartan 40 mg + Hydrochlorothiazide 12.5 mg', 'Glenmark Pharma'],
  ['Amlokind 5 Tablet', 'Amlodipine 5 mg', 'Mankind Pharma'],
  ['Stamlo 5 Tablet', 'Amlodipine 5 mg', "Dr. Reddy's Laboratories"],
  ['Losacar 50 Tablet', 'Losartan 50 mg', 'Zydus Healthcare'],
  ['Janumet 50/500 Tablet', 'Sitagliptin 50 mg + Metformin 500 mg', 'MSD Pharma'],
  ['Istamet 50/500 Tablet', 'Sitagliptin 50 mg + Metformin 500 mg', 'Sun Pharma'],
  ['Galvus Met 50/500 Tablet', 'Vildagliptin 50 mg + Metformin 500 mg', 'Novartis India'],
  ['Amaryl 1 Tablet', 'Glimepiride 1 mg', 'Sanofi India'],
  ['Eltroxin 50 Tablet', 'Levothyroxine 50 mcg', 'GSK India'],
  ['Lasix 40 Tablet', 'Furosemide 40 mg', 'Sanofi India'],
  ['Dytor 10 Tablet', 'Torsemide 10 mg', 'Cipla Ltd'],
  ['Azee 500 Tablet', 'Azithromycin 500 mg', 'Cipla Ltd'],
  ['Novamox 500 Capsule', 'Amoxycillin 500 mg', 'Cipla Ltd'],
  ['Levoflox 500 Tablet', 'Levofloxacin 500 mg', 'Cipla Ltd'],
  ['Doxy-1 L-DR Forte Capsule', 'Doxycycline 100 mg + Lactic Acid Bacillus', 'USV Pvt Ltd'],
  ['Montek LC Tablet', 'Montelukast 10 mg + Levocetirizine 5 mg', 'Sun Pharma'],
  ['Mucinac 600 Tablet', 'Acetylcysteine 600 mg', 'Cipla Ltd'],
  ['Emeset 4 Tablet', 'Ondansetron 4 mg', 'Cipla Ltd'],
  ['Calpol 500 Tablet', 'Paracetamol 500 mg', 'GSK India'],
  ['Brufen 400 Tablet', 'Ibuprofen 400 mg', 'Abbott India'],
  ['Zerodol-P Tablet', 'Aceclofenac 100 mg + Paracetamol 325 mg', 'Ipca Laboratories'],
  ['Saridon Tablet', 'Propyphenazone + Paracetamol + Caffeine', 'Bayer'],
  ['Disprin Tablet', 'Aspirin 350 mg', 'Reckitt'],
  ['Gelusil MPS Tablet', 'Antacid with Simethicone', 'Pfizer Ltd'],
  ['Eno Fruit Salt', 'Sodium Bicarbonate + Citric Acid', 'Haleon India'],
  ['Cremaffin Syrup', 'Liquid Paraffin + Milk of Magnesia', 'Abbott India'],
  ['Dulcolax Tablet', 'Bisacodyl 5 mg', 'Sanofi India'],
  ['Folvite 5 Tablet', 'Folic Acid 5 mg', 'Pfizer Ltd'],
  ['Supradyn Tablet', 'Multivitamin and Minerals', 'Bayer'],
  ['Evion 400 Capsule', 'Vitamin E 400 mg', 'P&G Health'],
  ['Limcee Tablet', 'Vitamin C 500 mg', 'Abbott India'],
  ['Uprise-D3 60K Capsule', 'Cholecalciferol 60000 IU', 'Alkem Laboratories'],
  ['Dexorange Syrup', 'Iron + Vitamin B12 + Folic Acid', 'Franco-Indian'],
  ['Soframycin Cream', 'Framycetin 1%', 'Sanofi India'],
  ['Candid Cream', 'Clotrimazole 1%', 'Glenmark Pharma'],
  ['Otrivin Nasal Spray', 'Xylometazoline 0.1%', 'Haleon India'],
  ['Vicks VapoRub', 'Menthol + Camphor + Eucalyptus Oil', 'P&G Health'],
  ['Moov Cream', 'Pain relief cream', 'Reckitt'],
  ['Strepsils Lozenges', 'Amylmetacresol + Dichlorobenzyl Alcohol', 'Reckitt'],
  ['Liv 52 Tablet', 'Herbal liver tonic', 'Himalaya Wellness'],
  ['Pudin Hara Pearls', 'Pudina Satva', 'Dabur India'],
];

export const catalog = LIST.map(([name, generic, maker], i) => ({
  name,
  generic,
  maker,
  common: i < COMMON_COUNT,
  key: name.toLowerCase(),
}));

// Best matches for what is typed: name start, then a word start, then composition
export function suggest(query, limit = 4, skip = () => false) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const scored = [];
  for (const item of catalog) {
    if (skip(item.key)) continue;
    let score = 0;
    if (item.key.startsWith(q)) score = 3;
    else if (item.key.split(/[\s-]+/).some((word) => word.startsWith(q))) score = 2;
    else if (item.generic.toLowerCase().includes(q)) score = 1;
    if (score) scored.push([score, item]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, item]) => item);
}

// exact name -> catalog entry, to fill composition and company for pasted lists
const byName = new Map(catalog.map((item) => [item.key, item]));
export const findExact = (name) => byName.get(name.trim().toLowerCase());
