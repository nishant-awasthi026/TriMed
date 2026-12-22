const { z } = require('zod');

function text(min, max) {
  return z.string().trim().min(min, `must be at least ${min} characters`).max(max);
}

// english + hindi, the website shows both
function bothLanguages(min, max) {
  return z.strictObject({ en: text(min, max), hi: text(min, max) });
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'use HH:MM, like 09:30');

// one day: null = closed, or [open, close]
const daySlot = z
  .tuple([time, time])
  .refine(([open, close]) => open < close, 'closing time must be after opening time')
  .nullable();

const detailsSchema = z.strictObject({
  name: bothLanguages(2, 120),
  licenceNo: text(3, 40),
  licenceHolder: bothLanguages(2, 120),
  address: bothLanguages(10, 300),
  area: bothLanguages(2, 120),
  landmark: bothLanguages(2, 120).nullable().default(null),
  city: text(2, 60),
  pincode: z.string().regex(/^\d{6}$/, 'must be 6 digits'),

  pharmacist: z.strictObject({
    name: bothLanguages(2, 120),
    regNo: text(3, 40),
  }),

  phone: z.string().regex(/^\d{10}$/, 'must be 10 digits, without +91'),
  whatsapp: z.string().regex(/^[6-9]\d{9}$/, 'must be a 10 digit mobile number').nullable().default(null),
  email: z.email('is not a valid email').nullable().default(null),
  mapUrl: z.string().trim().max(500).regex(/^https:\/\/\S+$/, 'must start with https://').nullable().default(null),

  rating: z
    .strictObject({
      score: z.number().min(1).max(5),
      reviews: z.number().int().min(0),
    })
    .nullable()
    .default(null),

  hours: z.array(daySlot).length(7, 'must have 7 days, Sunday first'),
  emergencyUntil: time.nullable().default(null),
});

module.exports = { detailsSchema };
