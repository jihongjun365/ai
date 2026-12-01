import { z } from 'zod';
const numberInput = z.union([z.number(), z.string().trim().min(1)]).transform(Number).pipe(z.number().finite());
export const verifyRequest = z.object({
  productName: z.string().trim().min(1).max(200),
  sellingPrice: numberInput.pipe(z.number().positive()),
  costPrice: numberInput.pipe(z.number().nonnegative()),
  shippingCost: numberInput.pipe(z.number().nonnegative()).default(5),
  platformFeeRate: numberInput.pipe(z.number().min(0).max(1)).default(0.15),
  platform: z.enum(['amazon', 'tiktok']).default('amazon'),
  category: z.string().trim().min(1).max(100).default('general'),
  asin: z.string().regex(/^[A-Z0-9]{10}$/i).optional(),
});
export const amazonRequest = z.object({
  asin: z.string().trim().regex(/^[A-Z0-9]{10}$/i).transform(v => v.toUpperCase()),
  marketplace: z.enum(['US', 'UK', 'CA', 'DE', 'FR', 'IT', 'ES', 'JP', 'AU']).default('US'),
});
export const tiktokRequest = z.object({
  keyword: z.string().trim().min(1).max(200),
  maxItems: z.number().int().min(1).max(50).default(20),
});
export const competitorsRequest = z.object({
  keyword: z.string().trim().min(1).max(200),
  limit: z.number().int().min(1).max(50).default(10),
});
