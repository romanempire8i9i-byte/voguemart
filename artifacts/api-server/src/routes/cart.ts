import { Router } from "express";
import { db } from "@workspace/db";
import {
  cartTable,
  productVariantsTable,
  productsTable,
  productImagesTable,
  categoriesTable,
  couponsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireCustomer } from "../middlewares/auth.js";

const router: Router = Router();

const SHIPPING_COST = 9.99;
const TAX_RATE = 0.05;

// In-memory coupon sessions (per user) – simple approach
const userCoupons = new Map<number, string>();

async function buildCartResponse(userId: number) {
  const cartItems = await db.select().from(cartTable).where(eq(cartTable.userId, userId));

  const items = await Promise.all(
    cartItems.map(async (item) => {
      const [variant] = await db
        .select()
        .from(productVariantsTable)
        .where(eq(productVariantsTable.id, item.variantId));
      if (!variant) return null;
      const [product] = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, variant.productId));
      if (!product) return null;
      const [img] = await db
        .select({ image: productImagesTable.image })
        .from(productImagesTable)
        .where(eq(productImagesTable.productId, product.id))
        .limit(1);
      const [cat] = await db
        .select({ name: categoriesTable.name })
        .from(categoriesTable)
        .where(eq(categoriesTable.id, product.categoryId));
      return {
        id: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
        product: {
          id: product.id,
          name: product.name,
          brand: product.brand,
          price: Number(product.price),
          discountPrice: product.discountPrice != null ? Number(product.discountPrice) : null,
          categoryId: product.categoryId,
          categoryName: cat?.name ?? null,
          primaryImage: img?.image ?? null,
          averageRating: null,
          reviewCount: 0,
          totalStock: variant.stock,
        },
        variant: { id: variant.id, productId: variant.productId, size: variant.size, color: variant.color, stock: variant.stock },
      };
    }),
  );

  const validItems = items.filter(Boolean) as NonNullable<typeof items[0]>[];
  const subtotal = validItems.reduce((s, item) => {
    const price = item.product.discountPrice ?? item.product.price;
    return s + price * item.quantity;
  }, 0);

  const couponCode = userCoupons.get(userId) ?? null;
  let discount = 0;
  if (couponCode) {
    const [coupon] = await db
      .select()
      .from(couponsTable)
      .where(and(eq(couponsTable.code, couponCode), eq(couponsTable.isActive, true)));
    if (coupon) {
      const min = coupon.minOrder != null ? Number(coupon.minOrder) : 0;
      if (subtotal >= min) {
        if (coupon.discountType === "percentage") {
          discount = (subtotal * Number(coupon.discount)) / 100;
        } else {
          discount = Number(coupon.discount);
        }
      }
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping = validItems.length > 0 ? SHIPPING_COST : 0;
  const tax = afterDiscount * TAX_RATE;
  const total = afterDiscount + shipping + tax;

  return {
    items: validItems,
    subtotal: Math.round(subtotal * 100) / 100,
    shipping: Math.round(shipping * 100) / 100,
    discount: Math.round(discount * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    total: Math.round(total * 100) / 100,
    couponCode,
  };
}

router.get("/cart", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  res.json(await buildCartResponse(userId));
});

router.post("/cart", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const { variantId, quantity = 1 } = req.body as { variantId?: number; quantity?: number };
  if (!variantId) {
    res.status(400).json({ error: "variantId is required" });
    return;
  }
  const [existing] = await db
    .select()
    .from(cartTable)
    .where(and(eq(cartTable.userId, userId), eq(cartTable.variantId, variantId)));
  if (existing) {
    await db
      .update(cartTable)
      .set({ quantity: existing.quantity + quantity })
      .where(eq(cartTable.id, existing.id));
  } else {
    await db.insert(cartTable).values({ userId, variantId, quantity });
  }
  res.status(201).json(await buildCartResponse(userId));
});

router.put("/cart/:itemId", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const raw = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const itemId = parseInt(raw, 10);
  const { quantity } = req.body as { quantity?: number };
  if (!quantity || quantity < 1) {
    res.status(400).json({ error: "Quantity must be at least 1" });
    return;
  }
  await db
    .update(cartTable)
    .set({ quantity })
    .where(and(eq(cartTable.id, itemId), eq(cartTable.userId, userId)));
  res.json(await buildCartResponse(userId));
});

router.delete("/cart/:itemId", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const raw = Array.isArray(req.params.itemId) ? req.params.itemId[0] : req.params.itemId;
  const itemId = parseInt(raw, 10);
  await db.delete(cartTable).where(and(eq(cartTable.id, itemId), eq(cartTable.userId, userId)));
  res.json(await buildCartResponse(userId));
});

router.post("/cart/coupon", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const { code } = req.body as { code?: string };
  if (!code) {
    res.status(400).json({ error: "Coupon code is required" });
    return;
  }
  const [coupon] = await db
    .select()
    .from(couponsTable)
    .where(and(eq(couponsTable.code, code.toUpperCase()), eq(couponsTable.isActive, true)));
  if (!coupon) {
    res.status(400).json({ error: "Invalid or expired coupon code" });
    return;
  }
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    res.status(400).json({ error: "Coupon has reached its usage limit" });
    return;
  }
  userCoupons.set(userId, code.toUpperCase());
  res.json(await buildCartResponse(userId));
});

router.delete("/cart/coupon", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  userCoupons.delete(userId);
  res.json(await buildCartResponse(userId));
});

export { userCoupons };
export default router;
