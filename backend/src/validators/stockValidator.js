const { z } = require('zod');

// empty text becomes null
function optionalText(max) {
  return z
    .string()
    .trim()
    .max(max)
    .nullable()
    .default(null)
    .transform((value) => value || null);
}

const medicine = z.strictObject({
  name: z.string().trim().min(2, 'must be at least 2 characters').max(120),
  generic: optionalText(300),
  maker: optionalText(120),
  status: z.enum(['in', 'low', 'out'], 'must be in, low or out'),
  qty: z.number().int().min(0).max(100000).default(0),
});

const id = z.number().int().positive();

function hasNoDuplicates(list) {
  return new Set(list).size === list.length;
}

const stockChangesSchema = z
  .strictObject({
    added: z.array(medicine).max(500).default([]),
    updated: z.array(medicine.extend({ id })).max(500).default([]), // send the full medicine
    removed: z.array(id).max(500).default([]),
  })
  .refine(
    (changes) => changes.added.length + changes.updated.length + changes.removed.length > 0,
    'send at least one change'
  )
  .refine((changes) => {
    const updatedIds = changes.updated.map((item) => item.id);
    const allIds = updatedIds.concat(changes.removed);
    return hasNoDuplicates(allIds);
  }, 'the same medicine id is sent twice');

module.exports = { stockChangesSchema };
