const { z } = require('zod');

const surplusCreateSchema = z.object({
  restaurantId: z.string().regex(/^[0-9a-f]{24}$/),
  title: z.string().min(1),
  description: z.string().optional(),
  originalPrice: z.number().positive(),
  discountedPrice: z.number().positive(),
  availableQuantity: z.number().int().min(0),
  pickupStart: z.string().datetime(),
  pickupEnd: z.string().datetime(),
  allergens: z.array(z.string()).optional(),
});

const surplusReserveSchema = z.object({
  listingId: z.string().regex(/^[0-9a-f]{24}$/),
  quantity: z.number().int().min(1),
});

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: result.error.issues });
  }
  req.body = result.data;
  next();
};

module.exports = { validate, surplusCreateSchema, surplusReserveSchema };
