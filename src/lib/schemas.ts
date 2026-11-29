import { z } from "zod";

export const ShopTypeSchema = z.enum([
  "grocery",
  "bakery",
  "pharmacy",
  "boutique",
]);

export type ShopType = z.infer<typeof ShopTypeSchema>;

export const InventoryItemInputSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  name: z
    .string()
    .trim()
    .min(1, "Item name is required")
    .max(120, "Item name must be 120 characters or less"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(60, "Category must be 60 characters or less"),
  stockQty: z.coerce
    .number()
    .finite("Stock quantity must be a valid number")
    .min(0, "Stock quantity cannot be negative")
    .max(100000, "Stock quantity is unreasonably large"),
  unit: z
    .string()
    .trim()
    .min(1, "Unit is required")
    .max(24, "Unit must be 24 characters or less")
    .default("pcs"),
  unitPrice: z.coerce
    .number()
    .finite("Unit price must be a valid number")
    .positive("Unit price must be greater than 0")
    .max(1000000, "Unit price is unreasonably large"),
  dailyVelocity: z.coerce
    .number()
    .finite("Daily sales velocity must be a valid number")
    .min(0, "Daily sales velocity cannot be negative")
    .max(10000, "Daily sales velocity is unreasonably large"),
  daysToExpiry: z
    .union([
      z.null(),
      z.coerce
        .number()
        .finite("Days to expiry must be a valid number")
        .min(-30, "Days to expiry out of range")
        .max(3650, "Days to expiry out of range"),
    ])
    .optional()
    .transform((val) => (val === undefined ? null : val)),
});

export type InventoryItemInput = z.infer<typeof InventoryItemInputSchema>;

export const TriageRequestSchema = z.object({
  shopName: z.string().trim().min(1).max(100).default("My Local Shop"),
  shopType: ShopTypeSchema.default("grocery"),
  items: z.array(InventoryItemInputSchema).min(1).max(500),
});

export const PromoToneSchema = z.enum(["friendly", "urgent", "vip"]);
export type PromoTone = z.infer<typeof PromoToneSchema>;

export const PromoLanguageSchema = z.enum(["english", "hinglish"]);
export type PromoLanguage = z.infer<typeof PromoLanguageSchema>;

export const PromoItemSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(60),
  stockQty: z.number().min(0),
  unit: z.string().trim().min(1).max(24),
  unitPrice: z.number().positive(),
  daysToExpiry: z.number().nullable(),
  status: z.enum(["EXPIRING_SOON", "DEAD_STOCK", "STOCKOUT_RISK", "HEALTHY"]),
  suggestedDiscountPct: z.number().min(0).max(90),
});

export const PromoRequestSchema = z.object({
  shopName: z.string().trim().min(1, "Shop name is required").max(100),
  shopType: ShopTypeSchema,
  neighborhood: z.string().trim().min(1).max(80).default("Your Neighborhood"),
  tone: PromoToneSchema.default("friendly"),
  language: PromoLanguageSchema.default("english"),
  customDiscountPct: z.number().min(5).max(80).optional(),
  items: z.array(PromoItemSchema).min(1, "Select at least one item").max(15),
  anchorItemName: z.string().trim().max(120).optional(),
});

export type PromoRequest = z.infer<typeof PromoRequestSchema>;
