// Where to put a city on the map. Shops only give a city name and a pincode,
// so known cities get their own point and the rest fall back to their postal region.

const CITIES = {
  // Uttar Pradesh
  lucknow: [26.85, 80.95], kanpur: [26.45, 80.33], varanasi: [25.32, 82.97], prayagraj: [25.44, 81.85],
  allahabad: [25.44, 81.85], agra: [27.18, 78.01], ghaziabad: [28.67, 77.45], noida: [28.54, 77.39],
  meerut: [28.98, 77.71], gorakhpur: [26.76, 83.37], bareilly: [28.37, 79.43], aligarh: [27.88, 78.08],
  jhansi: [25.45, 78.57], ayodhya: [26.8, 82.2], moradabad: [28.84, 78.77], saharanpur: [29.97, 77.55],
  mathura: [27.49, 77.67], firozabad: [27.15, 78.4], muzaffarnagar: [29.47, 77.7], shahjahanpur: [27.88, 79.91],
  rampur: [28.8, 79.03], sitapur: [27.57, 80.68], unnao: [26.55, 80.49], raebareli: [26.23, 81.23],
  sultanpur: [26.26, 82.07], azamgarh: [26.07, 83.18], mirzapur: [25.15, 82.57], basti: [26.8, 82.73],
  etawah: [26.78, 79.02], hardoi: [27.4, 80.13], banda: [25.48, 80.33], gonda: [27.13, 81.96],
  // rest of India
  delhi: [28.61, 77.21], 'new delhi': [28.61, 77.21], gurugram: [28.46, 77.03], gurgaon: [28.46, 77.03],
  faridabad: [28.41, 77.32], chandigarh: [30.73, 76.78], dehradun: [30.32, 78.03], haridwar: [29.95, 78.16],
  jaipur: [26.91, 75.79], jodhpur: [26.24, 73.02], udaipur: [24.59, 73.71], ahmedabad: [23.02, 72.57],
  surat: [21.17, 72.83], vadodara: [22.31, 73.18], mumbai: [19.08, 72.88], pune: [18.52, 73.86],
  nagpur: [21.15, 79.09], nashik: [20.0, 73.79], bhopal: [23.26, 77.41], indore: [22.72, 75.86],
  gwalior: [26.22, 78.18], jabalpur: [23.18, 79.95], raipur: [21.25, 81.63], patna: [25.59, 85.14],
  gaya: [24.79, 85.0], ranchi: [23.34, 85.31], jamshedpur: [22.8, 86.2], kolkata: [22.57, 88.36],
  bhubaneswar: [20.3, 85.82], guwahati: [26.14, 91.74], hyderabad: [17.39, 78.49], visakhapatnam: [17.69, 83.22],
  vijayawada: [16.51, 80.65], bengaluru: [12.97, 77.59], bangalore: [12.97, 77.59], mysuru: [12.3, 76.64],
  chennai: [13.08, 80.27], coimbatore: [11.02, 76.96], madurai: [9.93, 78.12], kochi: [9.93, 76.27],
  thiruvananthapuram: [8.52, 76.94], amritsar: [31.63, 74.87], ludhiana: [30.9, 75.86], jammu: [32.73, 74.86],
  srinagar: [34.08, 74.8], shimla: [31.1, 77.17],
};

// first two digits of the pincode -> rough middle of that postal region
const PIN_REGIONS = {
  11: [28.61, 77.21], 12: [29.0, 76.4], 13: [29.6, 76.4], 14: [31.0, 75.4], 15: [30.6, 75.1], 16: [30.73, 76.78],
  17: [31.9, 77.2], 18: [33.2, 75.0], 19: [34.1, 75.3],
  20: [28.2, 78.0], 21: [25.6, 81.9], 22: [26.6, 81.3], 23: [25.9, 79.6], 24: [29.2, 78.9], 25: [28.9, 77.6],
  26: [29.6, 79.3], 27: [26.8, 83.0], 28: [27.2, 78.0],
  30: [26.9, 75.8], 31: [25.4, 74.6], 32: [24.6, 73.7], 33: [27.8, 74.0], 34: [26.3, 73.0],
  36: [22.3, 70.8], 37: [23.0, 69.7], 38: [23.0, 72.6], 39: [21.6, 72.9],
  40: [19.1, 72.9], 41: [18.5, 74.0], 42: [20.0, 74.4], 43: [19.5, 76.3], 44: [20.9, 78.8],
  45: [22.9, 76.0], 46: [23.4, 77.8], 47: [25.0, 78.8], 48: [23.2, 80.5], 49: [21.6, 81.9],
  50: [17.6, 79.0], 51: [16.0, 79.8], 52: [16.4, 80.6], 53: [17.6, 82.8],
  56: [13.0, 77.5], 57: [13.4, 75.6], 58: [15.4, 75.3], 59: [15.8, 74.6],
  60: [12.9, 80.0], 61: [11.4, 79.3], 62: [9.6, 78.0], 63: [11.6, 78.0], 64: [11.0, 77.0],
  67: [11.4, 75.9], 68: [10.0, 76.4], 69: [8.9, 76.7],
  70: [22.6, 88.4], 71: [22.9, 88.0], 72: [23.2, 87.3], 73: [25.6, 88.4], 74: [23.6, 88.3],
  75: [20.4, 85.6], 76: [19.8, 84.0], 77: [21.5, 84.8], 78: [26.2, 92.4], 79: [25.5, 93.8],
  80: [25.6, 85.2], 81: [24.5, 86.0], 82: [24.0, 85.0], 83: [23.2, 85.7], 84: [26.2, 84.6], 85: [25.6, 86.9],
};

// [lat, lng] or null when we cannot place it
export function locate(city, pincode) {
  const known = CITIES[String(city || '').trim().toLowerCase()];
  if (known) return known;
  return PIN_REGIONS[String(pincode || '').slice(0, 2)] || null;
}
