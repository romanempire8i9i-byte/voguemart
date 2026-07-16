import { Router } from "express";
import { db } from "@workspace/db";
import { categoriesTable, productsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth.js";

const router: Router = Router();

router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
  // Count products per category
  const counts = await db
    .select({ categoryId: productsTable.categoryId, cnt: count() })
    .from(productsTable)
    .groupBy(productsTable.categoryId);
  const countMap = new Map(counts.map((c) => [c.categoryId, Number(c.cnt)]));
  res.json(
    cats.map((c) => ({
      id: c.id,
      name: c.name,
      image: c.image,
      productCount: countMap.get(c.id) ?? 0,
    })),
  );
});

router.get("/categories/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id));
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  const [{ cnt }] = await db
    .select({ cnt: count() })
    .from(productsTable)
    .where(eq(productsTable.categoryId, id));
  res.json({ id: cat.id, name: cat.name, image: cat.image, productCount: Number(cnt) });
});

router.post("/categories", requireAdmin, async (req, res): Promise<void> => {
  const { name, image } = req.body as { name?: string; image?: string };
  if (!name) {
    res.status(400).json({ error: "Category name is required" });
    return;
  }
  const [cat] = await db.insert(categoriesTable).values({ name, image: image ?? null }).returning();
  res.status(201).json({ id: cat.id, name: cat.name, image: cat.image, productCount: 0 });
});

router.put("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, image } = req.body as { name?: string; image?: string };
  const updates: Partial<{ name: string; image: string | null }> = {};
  if (name != null) updates.name = name;
  if (image != null) updates.image = image;
  const [cat] = await db.update(categoriesTable).set(updates).where(eq(categoriesTable.id, id)).returning();
  if (!cat) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  const [{ cnt }] = await db.select({ cnt: count() }).from(productsTable).where(eq(productsTable.categoryId, id));
  res.json({ id: cat.id, name: cat.name, image: cat.image, productCount: Number(cnt) });
});

router.delete("/categories/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.sendStatus(204);
});

export default router;
