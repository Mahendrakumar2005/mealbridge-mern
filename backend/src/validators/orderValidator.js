const { z } = require('zod');

const orderSchema = z.object({
  restaurantId: z.string().regex(/^[0-9a-f]{24}$/),
  items: z.array(z.object({
    menuItemId: z.string().regex(/^[0-9a-f]{24}$/),
    quantity: z.number().int().min(1),
  })).min(1),
});

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: result.error.issues });
  }
  req.body = result.data;
  next();
};

module.exports = { validate, orderSchema };
