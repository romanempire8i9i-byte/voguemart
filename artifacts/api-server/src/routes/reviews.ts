import { Router } from "express";
import { db } from "@workspace/db";
import { reviewsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireCustomer } from "../middlewares/auth.js";

const router: Router = Router();

router.get("/products/:id/reviews", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const productId = parseInt(raw, 10);
  const reviews = await db
    .select()
    .from(reviewsTable)
    .where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.approved, true)));

  const enriched = await Promise.all(
    reviews.map(async (r) => {
      let userName: string | null = null;
      if (r.userId) {
        const [u] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, r.userId));
        userName = u?.name ?? null;
      }
      return {
        id: r.id,
        productId: r.productId,
        userId: r.userId,
        rating: r.rating,
        review: r.review,
        approved: r.approved,
        userName,
        createdAt: r.createdAt,
      };
    }),
  );
  res.json(enriched);
});

router.post("/products/:id/reviews", requireCustomer, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const productId = parseInt(raw, 10);
  const { rating, review } = req.body as { rating?: number; review?: string };
  if (!rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }
  const userId = req.user!.id;
  const [r] = await db
    .insert(reviewsTable)
    .values({ productId, userId, rating, review: review ?? null, approved: false })
    .returning();
  const [u] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, userId));
  res.status(201).json({
    id: r.id,
    productId: r.productId,
    userId: r.userId,
    rating: r.rating,
    review: r.review,
    approved: r.approved,
    userName: u?.name ?? null,
    createdAt: r.createdAt,
  });
});

export default router;
