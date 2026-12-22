const crypto = require('crypto');

// store id = 3 to 30 lower case letters/digits, starts with a letter
const STORE_ID_PATTERN = /^[a-z][a-z0-9]{2,29}$/;

// these are our own urls, so they can never be a store id
const RESERVED_IDS = [
  'api', 'admin', 'cdn', 'assets', 'img', 'health', 'static',
  'login', 'signup', 'onboarding', 'app', 'help', 'about', 'robots',
  'insight', 'insights',
];

// words that only make the id long
const SKIP_WORDS = ['the', 'and', 'store', 'stores', 'shop'];

function isValidStoreId(value) {
  return STORE_ID_PATTERN.test(value) && !RESERVED_IDS.includes(value);
}

// "Sharma Medical Store" -> "sharmamedical482"
// hindi or short names fall back to "shop" + digits
function makeStoreId(shopName, digits = 3) {
  const words = shopName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !SKIP_WORDS.includes(word));

  let base = words.join('').replace(/^[0-9]+/, '').slice(0, 14);
  if (base.length < 3) {
    base = 'shop';
  }

  const min = 10 ** (digits - 1);
  const number = crypto.randomInt(min, min * 10);
  return base + number;
}

module.exports = { isValidStoreId, makeStoreId };
