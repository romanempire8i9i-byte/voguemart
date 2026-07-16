import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderItemsTable,
  cartTable,
  productVariantsTable,
  productsTable,
  productImagesTable,
  categoriesTable,
  couponsTable,
  usersTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireCustomer } from "../middlewares/auth.js";
import { userCoupons } from "./cart.js";

const router: Router = Router();

async function enrichOrder(order: typeof ordersTable.$inferSelect, withUser = false) {
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  const enrichedItems = await Promise.all(
    items.map(async (item) => {
      const [variant] = await db.select().from(productVariantsTable).where(eq(productVariantsTable.id, item.variantId));
      const [product] = variant
        ? await db.select().from(productsTable).where(eq(productsTable.id, variant.productId))
        : [null];
      const [img] = product
        ? await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, product.id)).limit(1)
        : [null];
      const [cat] = product
        ? await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId))
        : [null];
      return {
        id: item.id,
        orderId: item.orderId,
        variantId: item.variantId,
        quantity: item.quantity,
        price: Number(item.price),
        product: product
          ? {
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
              totalStock: variant?.stock ?? 0,
            }
          : null,
        variant: variant
          ? { id: variant.id, productId: variant.productId, size: variant.size, color: variant.color, stock: variant.stock }
          : null,
      };
    }),
  );

  let userName: string | null = null;
  let userEmail: string | null = null;
  if (withUser) {
    const [u] = await db.select({ name: usersTable.name, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, order.userId));
    userName = u?.name ?? null;
    userEmail = u?.email ?? null;
  }

  return {
    id: order.id,
    userId: order.userId,
    status: order.status,
    paymentMethod: order.paymentMethod,
    shippingAddress: order.shippingAddress,
    totalPrice: Number(order.totalPrice),
    createdAt: order.createdAt,
    items: enrichedItems,
    userName,
    userEmail,
  };
}

router.get("/orders", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.userId, userId));
  const enriched = await Promise.all(orders.map((o) => enrichOrder(o)));
  res.json(enriched);
});

router.get("/orders/:id", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, id), eq(ordersTable.userId, userId)));
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(await enrichOrder(order));
});

router.post("/orders", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const { paymentMethod, shippingAddress, couponCode } = req.body as {
    paymentMethod?: string;
    shippingAddress?: string;
    couponCode?: string;
  };
  if (!paymentMethod || !shippingAddress) {
    res.status(400).json({ error: "Payment method and shipping address are required" });
    return;
  }

  const cartItems = await db.select().from(cartTable).where(eq(cartTable.userId, userId));
  if (cartItems.length === 0) {
    res.status(400).json({ error: "Cart is empty" });
    return;
  }

  // Calculate total
  let subtotal = 0;
  const orderItemsData: { variantId: number; quantity: number; price: number }[] = [];
  for (const item of cartItems) {
    const [variant] = await db.select().from(productVariantsTable).where(eq(productVariantsTable.id, item.variantId));
    if (!variant) continue;
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, variant.productId));
    if (!product) continue;
    const price = product.discountPrice != null ? Number(product.discountPrice) : Number(product.price);
    subtotal += price * item.quantity;
    orderItemsData.push({ variantId: item.variantId, quantity: item.quantity, price });
  }

  const appliedCoupon = couponCode ?? userCoupons.get(userId);
  let discount = 0;
  if (appliedCoupon) {
    const [coupon] = await db
      .select()
      .from(couponsTable)
      .where(and(eq(couponsTable.code, appliedCoupon), eq(couponsTable.isActive, true)));
    if (coupon) {
      const min = coupon.minOrder != null ? Number(coupon.minOrder) : 0;
      if (subtotal >= min) {
        if (coupon.discountType === "percentage") {
          discount = (subtotal * Number(coupon.discount)) / 100;
        } else {
          discount = Number(coupon.discount);
        }
        await db
          .update(couponsTable)
          .set({ usedCount: coupon.usedCount + 1 })
          .where(eq(couponsTable.id, coupon.id));
      }
    }
  }

  const shipping = 9.99;
  const tax = Math.max(0, subtotal - discount) * 0.05;
  const totalPrice = Math.max(0, subtotal - discount) + shipping + tax;

  const [order] = await db
    .insert(ordersTable)
    .values({
      userId,
      status: "pending",
      paymentMethod,
      shippingAddress,
      totalPrice: String(Math.round(totalPrice * 100) / 100),
      couponCode: appliedCoupon ?? null,
    })
    .returning();

  if (orderItemsData.length > 0) {
    await db.insert(orderItemsTable).values(
      orderItemsData.map((i) => ({ orderId: order.id, variantId: i.variantId, quantity: i.quantity, price: String(i.price) })),
    );
  }

  // Clear cart
  await db.delete(cartTable).where(eq(cartTable.userId, userId));
  userCoupons.delete(userId);

  res.status(201).json(await enrichOrder(order));
});

export { enrichOrder };
export default router;
