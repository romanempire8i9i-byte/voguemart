import { Router } from "express";
import { db } from "@workspace/db";
import {
  wishlistTable,
  productsTable,
  productImagesTable,
  productVariantsTable,
  reviewsTable,
  categoriesTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireCustomer } from "../middlewares/auth.js";

const router: Router = Router();

router.get("/wishlist", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const items = await db.select().from(wishlistTable).where(eq(wishlistTable.userId, userId));
  const enriched = await Promise.all(
    items.map(async (item) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      if (!product) return null;
      const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, product.id)).limit(1);
      const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));
      const variants = await db.select({ stock: productVariantsTable.stock }).from(productVariantsTable).where(eq(productVariantsTable.productId, product.id));
      const reviews = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(and(eq(reviewsTable.productId, product.id), eq(reviewsTable.approved, true)));
      const totalStock = variants.reduce((s, v) => s + v.stock, 0);
      const reviewCount = reviews.length;
      const avgRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
      return {
        id: item.id,
        productId: item.productId,
        product: {
          id: product.id,
          name: product.name,
          brand: product.brand,
          price: Number(product.price),
          discountPrice: product.discountPrice != null ? Number(product.discountPrice) : null,
          categoryId: product.categoryId,
          categoryName: cat?.name ?? null,
          primaryImage: img?.image ?? null,
          averageRating: avgRating != null ? Math.round(avgRating * 10) / 10 : null,
          reviewCount,
          totalStock,
        },
      };
    }),
  );
  res.json(enriched.filter(Boolean));
});

router.post("/wishlist", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const { productId } = req.body as { productId?: number };
  if (!productId) {
    res.status(400).json({ error: "productId is required" });
    return;
  }
  const [existing] = await db
    .select()
    .from(wishlistTable)
    .where(and(eq(wishlistTable.userId, userId), eq(wishlistTable.productId, productId)));
  if (existing) {
    res.status(400).json({ error: "Product already in wishlist" });
    return;
  }
  const [item] = await db.insert(wishlistTable).values({ userId, productId }).returning();
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, productId)).limit(1);
  const [cat] = product
    ? await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId))
    : [null];
  res.status(201).json({
    id: item.id,
    productId: item.productId,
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
          totalStock: 0,
        }
      : null,
  });
});

router.delete("/wishlist/:productId", requireCustomer, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const raw = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
  const productId = parseInt(raw, 10);
  await db.delete(wishlistTable).where(and(eq(wishlistTable.userId, userId), eq(wishlistTable.productId, productId)));
  res.sendStatus(204);
});

export default router;
