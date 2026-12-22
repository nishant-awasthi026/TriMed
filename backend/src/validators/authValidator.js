const { z } = require('zod');
const { isValidStoreId } = require('../utils/storeId');

const storeIdField = z
  .string()
  .trim()
  .toLowerCase()
  .refine(isValidStoreId, 'use 3 to 30 lower case letters and digits, starting with a letter');

const newPassword = z.string().min(8, 'must be at least 8 characters').max(64);

const loginSchema = z.strictObject({
  storeId: storeIdField,
  password: z.string().min(1, 'is required').max(64),
});

// admin makes a store with a chosen id
const createStoreSchema = z.strictObject({
  storeId: storeIdField,
  password: newPassword,
});

// shop owner signs up, the server picks the id
const signupSchema = z.strictObject({
  shopName: z.string().trim().min(2, 'must be at least 2 characters').max(120),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'must be a 10 digit mobile number'),
  password: newPassword,
});

module.exports = { loginSchema, createStoreSchema, signupSchema };
