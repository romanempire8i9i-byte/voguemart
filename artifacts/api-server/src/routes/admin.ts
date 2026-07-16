import { Router } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderItemsTable,
  usersTable,
  productsTable,
  productImagesTable,
  productVariantsTable,
  reviewsTable,
  messagesTable,
  couponsTable,
  categoriesTable,
} from "@workspace/db";
import { eq, and, count, sum, sql, desc, like, or } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth.js";
import { enrichOrder } from "./orders.js";

const router: Router = Router();

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
router.get("/admin/dashboard", requireAdmin, async (_req, res): Promise<void> => {
  const [{ totalRevenue }] = await db
    .select({ totalRevenue: sum(ordersTable.totalPrice) })
    .from(ordersTable)
    .where(sql`${ordersTable.status} != 'cancelled'`);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [{ todayRevenue }] = await db
    .select({ todayRevenue: sum(ordersTable.totalPrice) })
    .from(ordersTable)
    .where(and(sql`${ordersTable.status} != 'cancelled'`, sql`${ordersTable.createdAt} >= ${today}`));

  const [{ totalOrders }] = await db.select({ totalOrders: count() }).from(ordersTable);
  const [{ totalCustomers }] = await db.select({ totalCustomers: count() }).from(usersTable);
  const [{ totalProducts }] = await db.select({ totalProducts: count() }).from(productsTable);

  // Low stock: products with total stock < 10
  const allVariants = await db.select({ productId: productVariantsTable.productId, stock: productVariantsTable.stock }).from(productVariantsTable);
  const stockByProduct = new Map<number, number>();
  for (const v of allVariants) {
    stockByProduct.set(v.productId, (stockByProduct.get(v.productId) ?? 0) + v.stock);
  }
  const lowStockCount = [...stockByProduct.values()].filter((s) => s < 10).length;

  const [{ pendingOrders }] = await db
    .select({ pendingOrders: count() })
    .from(ordersTable)
    .where(eq(ordersTable.status, "pending"));

  // Recent orders (last 5)
  const recentOrderRows = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5);
  const recentOrders = await Promise.all(recentOrderRows.map((o) => enrichOrder(o, true)));

  // Top products (by order item count)
  const topProductRows = await db
    .select({ productId: productVariantsTable.productId, orderCount: count() })
    .from(orderItemsTable)
    .innerJoin(productVariantsTable, eq(orderItemsTable.variantId, productVariantsTable.id))
    .groupBy(productVariantsTable.productId)
    .orderBy(desc(count()))
    .limit(5);

  const topProducts = await Promise.all(
    topProductRows.map(async (row) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, row.productId));
      if (!product) return null;
      const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, product.id)).limit(1);
      const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));
      const variants = await db.select({ stock: productVariantsTable.stock }).from(productVariantsTable).where(eq(productVariantsTable.productId, product.id));
      return {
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
        totalStock: variants.reduce((s, v) => s + v.stock, 0),
      };
    }),
  );

  // Category breakdown
  const cats = await db.select().from(categoriesTable);
  const categoryBreakdown = await Promise.all(
    cats.map(async (cat) => {
      const products = await db.select({ id: productsTable.id }).from(productsTable).where(eq(productsTable.categoryId, cat.id));
      const productIds = products.map((p) => p.id);
      let revenue = 0;
      if (productIds.length > 0) {
        const variantRows = await db
          .select({ variantId: productVariantsTable.id, productId: productVariantsTable.productId })
          .from(productVariantsTable)
          .where(sql`${productVariantsTable.productId} = ANY(ARRAY[${sql.join(productIds.map((id) => sql`${id}`), sql`, `)}]::int[])`);
        const variantIdSet = new Set(variantRows.map((v) => v.variantId));
        const orderItems = await db.select({ variantId: orderItemsTable.variantId, quantity: orderItemsTable.quantity, price: orderItemsTable.price }).from(orderItemsTable);
        for (const item of orderItems) {
          if (variantIdSet.has(item.variantId)) {
            revenue += Number(item.price) * item.quantity;
          }
        }
      }
      return { name: cat.name, count: productIds.length, revenue: Math.round(revenue * 100) / 100 };
    }),
  );

  res.json({
    totalRevenue: Math.round(Number(totalRevenue ?? 0) * 100) / 100,
    todayRevenue: Math.round(Number(todayRevenue ?? 0) * 100) / 100,
    totalOrders: Number(totalOrders),
    totalCustomers: Number(totalCustomers),
    totalProducts: Number(totalProducts),
    lowStockCount,
    pendingOrders: Number(pendingOrders),
    recentOrders,
    topProducts: topProducts.filter(Boolean),
    categoryBreakdown,
  });
});

// ─── SALES ANALYTICS ─────────────────────────────────────────────────────────
router.get("/admin/analytics/sales", requireAdmin, async (_req, res): Promise<void> => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYear = new Date().getFullYear();
  const result = months.map((month, i) => {
    const start = new Date(currentYear, i, 1);
    const end = new Date(currentYear, i + 1, 0);
    return { month, start, end };
  });

  const data = await Promise.all(
    result.map(async ({ month, start, end }) => {
      const [{ revenue }] = await db
        .select({ revenue: sum(ordersTable.totalPrice) })
        .from(ordersTable)
        .where(and(
          sql`${ordersTable.createdAt} >= ${start}`,
          sql`${ordersTable.createdAt} <= ${end}`,
          sql`${ordersTable.status} != 'cancelled'`,
        ));
      const [{ orders }] = await db
        .select({ orders: count() })
        .from(ordersTable)
        .where(and(
          sql`${ordersTable.createdAt} >= ${start}`,
          sql`${ordersTable.createdAt} <= ${end}`,
        ));
      return { month, revenue: Math.round(Number(revenue ?? 0) * 100) / 100, orders: Number(orders) };
    }),
  );

  res.json(data);
});

// ─── ORDERS ───────────────────────────────────────────────────────────────────
router.get("/admin/orders", requireAdmin, async (req, res): Promise<void> => {
  const { status, search } = req.query as { status?: string; search?: string };
  let rows = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  if (status) rows = rows.filter((o) => o.status === status);
  if (search) {
    const term = search.toLowerCase();
    const users = await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable);
    const matchingUserIds = new Set(users.filter((u) => u.name.toLowerCase().includes(term)).map((u) => u.id));
    rows = rows.filter((o) => String(o.id).includes(term) || matchingUserIds.has(o.userId));
  }
  const enriched = await Promise.all(rows.map((o) => enrichOrder(o, true)));
  res.json(enriched);
});

router.put("/admin/orders/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { status } = req.body as { status?: string };
  if (!status) {
    res.status(400).json({ error: "Status is required" });
    return;
  }
  const [order] = await db.update(ordersTable).set({ status }).where(eq(ordersTable.id, id)).returning();
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json(await enrichOrder(order, true));
});

router.delete("/admin/orders/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(orderItemsTable).where(eq(orderItemsTable.orderId, id));
  await db.delete(ordersTable).where(eq(ordersTable.id, id));
  res.sendStatus(204);
});

// ─── CUSTOMERS ────────────────────────────────────────────────────────────────
router.get("/admin/customers", requireAdmin, async (req, res): Promise<void> => {
  const { search } = req.query as { search?: string };
  let users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  if (search) {
    const term = search.toLowerCase();
    users = users.filter((u) => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
  }
  res.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      isActive: u.isActive,
      createdAt: u.createdAt,
    })),
  );
});

router.put("/admin/customers/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { isActive, name } = req.body as { isActive?: boolean; name?: string };
  const updates: Record<string, unknown> = {};
  if (isActive != null) updates.isActive = isActive;
  if (name != null) updates.name = name;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, id)).returning();
  if (!user) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  res.json({ id: user.id, name: user.name, email: user.email, phone: user.phone, isActive: user.isActive, createdAt: user.createdAt });
});

router.delete("/admin/customers/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.sendStatus(204);
});

// ─── REVIEWS ──────────────────────────────────────────────────────────────────
router.get("/admin/reviews", requireAdmin, async (_req, res): Promise<void> => {
  const reviews = await db.select().from(reviewsTable).orderBy(desc(reviewsTable.createdAt));
  const enriched = await Promise.all(
    reviews.map(async (r) => {
      let userName: string | null = null;
      if (r.userId) {
        const [u] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, r.userId));
        userName = u?.name ?? null;
      }
      return { id: r.id, productId: r.productId, userId: r.userId, rating: r.rating, review: r.review, approved: r.approved, userName, createdAt: r.createdAt };
    }),
  );
  res.json(enriched);
});

router.delete("/admin/reviews/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
  res.sendStatus(204);
});

router.put("/admin/reviews/:id/approve", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [review] = await db.update(reviewsTable).set({ approved: true }).where(eq(reviewsTable.id, id)).returning();
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }
  let userName: string | null = null;
  if (review.userId) {
    const [u] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, review.userId));
    userName = u?.name ?? null;
  }
  res.json({ id: review.id, productId: review.productId, userId: review.userId, rating: review.rating, review: review.review, approved: review.approved, userName, createdAt: review.createdAt });
});

// ─── MESSAGES ────────────────────────────────────────────────────────────────
router.get("/admin/messages", requireAdmin, async (_req, res): Promise<void> => {
  const messages = await db.select().from(messagesTable).orderBy(desc(messagesTable.createdAt));
  res.json(messages);
});

router.delete("/admin/messages/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(messagesTable).where(eq(messagesTable.id, id));
  res.sendStatus(204);
});

// ─── COUPONS ─────────────────────────────────────────────────────────────────
router.get("/admin/coupons", requireAdmin, async (_req, res): Promise<void> => {
  const coupons = await db.select().from(couponsTable).orderBy(desc(couponsTable.createdAt));
  res.json(
    coupons.map((c) => ({
      id: c.id,
      code: c.code,
      discount: Number(c.discount),
      discountType: c.discountType,
      minOrder: c.minOrder != null ? Number(c.minOrder) : null,
      maxUses: c.maxUses,
      usedCount: c.usedCount,
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
      isActive: c.isActive,
    })),
  );
});

router.post("/admin/coupons", requireAdmin, async (req, res): Promise<void> => {
  const { code, discount, discountType = "percentage", minOrder, maxUses, expiresAt, isActive = true } = req.body as {
    code?: string; discount?: number; discountType?: string;
    minOrder?: number; maxUses?: number; expiresAt?: string; isActive?: boolean;
  };
  if (!code || discount == null) {
    res.status(400).json({ error: "Code and discount are required" });
    return;
  }
  const [coupon] = await db
    .insert(couponsTable)
    .values({
      code: code.toUpperCase(),
      discount: String(discount),
      discountType,
      minOrder: minOrder != null ? String(minOrder) : null,
      maxUses: maxUses ?? null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive,
    })
    .returning();
  res.status(201).json({
    id: coupon.id,
    code: coupon.code,
    discount: Number(coupon.discount),
    discountType: coupon.discountType,
    minOrder: coupon.minOrder != null ? Number(coupon.minOrder) : null,
    maxUses: coupon.maxUses,
    usedCount: coupon.usedCount,
    expiresAt: coupon.expiresAt ? coupon.expiresAt.toISOString() : null,
    isActive: coupon.isActive,
  });
});

router.put("/admin/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { code, discount, discountType, minOrder, maxUses, expiresAt, isActive } = req.body as {
    code?: string; discount?: number; discountType?: string;
    minOrder?: number; maxUses?: number; expiresAt?: string; isActive?: boolean;
  };
  const updates: Record<string, unknown> = {};
  if (code != null) updates.code = code.toUpperCase();
  if (discount != null) updates.discount = String(discount);
  if (discountType != null) updates.discountType = discountType;
  if (minOrder != null) updates.minOrder = String(minOrder);
  if (maxUses != null) updates.maxUses = maxUses;
  if (expiresAt != null) updates.expiresAt = new Date(expiresAt);
  if (isActive != null) updates.isActive = isActive;
  const [coupon] = await db.update(couponsTable).set(updates).where(eq(couponsTable.id, id)).returning();
  if (!coupon) {
    res.status(404).json({ error: "Coupon not found" });
    return;
  }
  res.json({
    id: coupon.id,
    code: coupon.code,
    discount: Number(coupon.discount),
    discountType: coupon.discountType,
    minOrder: coupon.minOrder != null ? Number(coupon.minOrder) : null,
    maxUses: coupon.maxUses,
    usedCount: coupon.usedCount,
    expiresAt: coupon.expiresAt ? coupon.expiresAt.toISOString() : null,
    isActive: coupon.isActive,
  });
});

router.delete("/admin/coupons/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(couponsTable).where(eq(couponsTable.id, id));
  res.sendStatus(204);
});

export default router;
