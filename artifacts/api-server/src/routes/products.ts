import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  productImagesTable,
  productVariantsTable,
  categoriesTable,
  reviewsTable,
} from "@workspace/db";
import { eq, and, gte, lte, like, or, sql, desc, asc, isNotNull } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth.js";

const router: Router = Router();

// Helper to build product summary
async function getProductSummary(productId: number) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, productId));
  if (!product) return null;
  const [cat] = product.categoryId
    ? await db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId))
    : [null];
  const images = await db
    .select()
    .from(productImagesTable)
    .where(eq(productImagesTable.productId, productId))
    .limit(1);
  const variantsData = await db
    .select({ stock: productVariantsTable.stock })
    .from(productVariantsTable)
    .where(eq(productVariantsTable.productId, productId));
  const totalStock = variantsData.reduce((s, v) => s + (v.stock ?? 0), 0);
  const ratingsData = await db
    .select({ rating: reviewsTable.rating })
    .from(reviewsTable)
    .where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.approved, true)));
  const reviewCount = ratingsData.length;
  const averageRating =
    reviewCount > 0 ? ratingsData.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  return {
    id: product.id,
    name: product.name,
    brand: product.brand,
    price: Number(product.price),
    discountPrice: product.discountPrice != null ? Number(product.discountPrice) : null,
    categoryId: product.categoryId,
    categoryName: cat?.name ?? null,
    primaryImage: images[0]?.image ?? null,
    averageRating: averageRating != null ? Math.round(averageRating * 10) / 10 : null,
    reviewCount,
    totalStock,
  };
}

// GET /products
router.get("/products", async (req, res): Promise<void> => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    color,
    size,
    sort,
    page = "1",
    limit = "12",
    onSale,
  } = req.query as Record<string, string | undefined>;

  const pageNum = Math.max(1, parseInt(page ?? "1", 10));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit ?? "12", 10)));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(productsTable.name, `%${search}%`),
        like(productsTable.brand, `%${search}%`),
        like(productsTable.description, `%${search}%`),
      ),
    );
  }
  if (category) {
    const catId = parseInt(category, 10);
    if (!isNaN(catId)) conditions.push(eq(productsTable.categoryId, catId));
  }
  if (brand) {
    conditions.push(like(productsTable.brand, `%${brand}%`));
  }
  if (minPrice) {
    const min = parseFloat(minPrice);
    if (!isNaN(min)) conditions.push(gte(productsTable.price, String(min)));
  }
  if (maxPrice) {
    const max = parseFloat(maxPrice);
    if (!isNaN(max)) conditions.push(lte(productsTable.price, String(max)));
  }
  if (onSale === "true") {
    conditions.push(isNotNull(productsTable.discountPrice));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  let query = db.select().from(productsTable);
  if (where) query = query.where(where) as typeof query;

  // Sort
  let sortedQuery = query;
  if (sort === "price_asc") sortedQuery = sortedQuery.orderBy(asc(productsTable.price)) as typeof query;
  else if (sort === "price_desc") sortedQuery = sortedQuery.orderBy(desc(productsTable.price)) as typeof query;
  else sortedQuery = sortedQuery.orderBy(desc(productsTable.createdAt)) as typeof query;

  const allProducts = await sortedQuery;

  // Filter by color/size (requires variant join — do in memory for now)
  let filtered = allProducts;
  if (color || size) {
    const variantFilters = await db.select().from(productVariantsTable);
    const matchingProductIds = new Set(
      variantFilters
        .filter((v) => {
          const matchColor = color ? v.color.toLowerCase() === color.toLowerCase() : true;
          const matchSize = size ? v.size.toUpperCase() === size.toUpperCase() : true;
          return matchColor && matchSize && v.stock > 0;
        })
        .map((v) => v.productId),
    );
    filtered = allProducts.filter((p) => matchingProductIds.has(p.id));
  }

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limitNum);

  // Enrich with images, ratings, stock
  const products = await Promise.all(
    paginated.map(async (p) => {
      const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
      const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, p.id)).limit(1);
      const variants = await db.select({ stock: productVariantsTable.stock }).from(productVariantsTable).where(eq(productVariantsTable.productId, p.id));
      const reviews = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(and(eq(reviewsTable.productId, p.id), eq(reviewsTable.approved, true)));
      const totalStock = variants.reduce((s, v) => s + (v.stock ?? 0), 0);
      const reviewCount = reviews.length;
      const averageRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        price: Number(p.price),
        discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
        categoryId: p.categoryId,
        categoryName: cat?.name ?? null,
        primaryImage: img?.image ?? null,
        averageRating: averageRating != null ? Math.round(averageRating * 10) / 10 : null,
        reviewCount,
        totalStock,
      };
    }),
  );

  // Sort by rating if requested
  let finalProducts = products;
  if (sort === "rating") {
    finalProducts = [...products].sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
  }

  res.json({ products: finalProducts, total, page: pageNum, limit: limitNum });
});

// GET /products/featured
router.get("/products/featured", async (_req, res): Promise<void> => {
  const allProducts = await db.select().from(productsTable).orderBy(desc(productsTable.createdAt));

  const enrich = async (p: typeof allProducts[0]) => {
    const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
    const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, p.id)).limit(1);
    const variants = await db.select({ stock: productVariantsTable.stock }).from(productVariantsTable).where(eq(productVariantsTable.productId, p.id));
    const reviews = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(and(eq(reviewsTable.productId, p.id), eq(reviewsTable.approved, true)));
    const totalStock = variants.reduce((s, v) => s + (v.stock ?? 0), 0);
    const reviewCount = reviews.length;
    const avgRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      price: Number(p.price),
      discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
      categoryId: p.categoryId,
      categoryName: cat?.name ?? null,
      primaryImage: img?.image ?? null,
      averageRating: avgRating != null ? Math.round(avgRating * 10) / 10 : null,
      reviewCount,
      totalStock,
    };
  };

  const enriched = await Promise.all(allProducts.map(enrich));

  const trending = enriched.slice(0, 8);
  const newArrivals = enriched.slice(0, 8);
  const flashSale = enriched.filter((p) => p.discountPrice != null).slice(0, 8);
  const bestSellers = [...enriched].sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)).slice(0, 8);

  res.json({ trending, newArrivals, flashSale, bestSellers });
});

// GET /products/:id
router.get("/products/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));
  const images = await db.select().from(productImagesTable).where(eq(productImagesTable.productId, id));
  const variants = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, id));
  const reviews = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(and(eq(reviewsTable.productId, id), eq(reviewsTable.approved, true)));
  const reviewCount = reviews.length;
  const averageRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  res.json({
    id: product.id,
    name: product.name,
    description: product.description,
    brand: product.brand,
    price: Number(product.price),
    discountPrice: product.discountPrice != null ? Number(product.discountPrice) : null,
    material: product.material,
    categoryId: product.categoryId,
    categoryName: cat?.name ?? null,
    images: images.map((i) => ({ id: i.id, productId: i.productId, image: i.image })),
    variants: variants.map((v) => ({ id: v.id, productId: v.productId, size: v.size, color: v.color, stock: v.stock })),
    averageRating: averageRating != null ? Math.round(averageRating * 10) / 10 : null,
    reviewCount,
    createdAt: product.createdAt,
  });
});

// GET /products/:id/related
router.get("/products/:id/related", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [product] = await db.select({ categoryId: productsTable.categoryId }).from(productsTable).where(eq(productsTable.id, id));
  if (!product) {
    res.json([]);
    return;
  }
  const related = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.categoryId, product.categoryId), sql`${productsTable.id} != ${id}`))
    .limit(6);
  const enriched = await Promise.all(
    related.map(async (p) => {
      const [img] = await db.select({ image: productImagesTable.image }).from(productImagesTable).where(eq(productImagesTable.productId, p.id)).limit(1);
      const variants = await db.select({ stock: productVariantsTable.stock }).from(productVariantsTable).where(eq(productVariantsTable.productId, p.id));
      const reviews = await db.select({ rating: reviewsTable.rating }).from(reviewsTable).where(and(eq(reviewsTable.productId, p.id), eq(reviewsTable.approved, true)));
      const totalStock = variants.reduce((s, v) => s + v.stock, 0);
      const reviewCount = reviews.length;
      const avgRating = reviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        price: Number(p.price),
        discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
        categoryId: p.categoryId,
        categoryName: null,
        primaryImage: img?.image ?? null,
        averageRating: avgRating != null ? Math.round(avgRating * 10) / 10 : null,
        reviewCount,
        totalStock,
      };
    }),
  );
  res.json(enriched);
});

// POST /products (admin)
router.post("/products", requireAdmin, async (req, res): Promise<void> => {
  const { name, description, brand, price, discountPrice, material, categoryId, images = [], variants = [] } = req.body as {
    name: string; description?: string; brand?: string; price: number; discountPrice?: number;
    material?: string; categoryId: number; images?: string[]; variants?: { size: string; color: string; stock: number }[];
  };
  if (!name || !price || !categoryId) {
    res.status(400).json({ error: "Name, price, and categoryId are required" });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    name, description: description ?? null, brand: brand ?? null,
    price: String(price), discountPrice: discountPrice != null ? String(discountPrice) : null,
    material: material ?? null, categoryId,
  }).returning();

  if (images.length > 0) {
    await db.insert(productImagesTable).values(images.map((img) => ({ productId: product.id, image: img })));
  }
  if (variants.length > 0) {
    await db.insert(productVariantsTable).values(variants.map((v) => ({ productId: product.id, size: v.size, color: v.color, stock: v.stock })));
  }

  const summary = await getProductSummary(product.id);
  const imgs = await db.select().from(productImagesTable).where(eq(productImagesTable.productId, product.id));
  const varis = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, product.id));
  res.status(201).json({ ...summary, description: product.description, material: product.material, images: imgs, variants: varis, createdAt: product.createdAt });
});

// PUT /products/:id (admin)
router.put("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, description, brand, price, discountPrice, material, categoryId, images, variants } = req.body as {
    name?: string; description?: string; brand?: string; price?: number; discountPrice?: number;
    material?: string; categoryId?: number; images?: string[]; variants?: { size: string; color: string; stock: number }[];
  };
  const updates: Record<string, unknown> = {};
  if (name != null) updates.name = name;
  if (description != null) updates.description = description;
  if (brand != null) updates.brand = brand;
  if (price != null) updates.price = String(price);
  if (discountPrice != null) updates.discountPrice = String(discountPrice);
  if (material != null) updates.material = material;
  if (categoryId != null) updates.categoryId = categoryId;

  const [product] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  if (images != null) {
    await db.delete(productImagesTable).where(eq(productImagesTable.productId, id));
    if (images.length > 0) await db.insert(productImagesTable).values(images.map((img) => ({ productId: id, image: img })));
  }
  if (variants != null) {
    await db.delete(productVariantsTable).where(eq(productVariantsTable.productId, id));
    if (variants.length > 0) await db.insert(productVariantsTable).values(variants.map((v) => ({ productId: id, size: v.size, color: v.color, stock: v.stock })));
  }
  const summary = await getProductSummary(id);
  const imgs = await db.select().from(productImagesTable).where(eq(productImagesTable.productId, id));
  const varis = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, id));
  res.json({ ...summary, description: product.description, material: product.material, images: imgs, variants: varis, createdAt: product.createdAt });
});

// DELETE /products/:id (admin)
router.delete("/products/:id", requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(productImagesTable).where(eq(productImagesTable.productId, id));
  await db.delete(productVariantsTable).where(eq(productVariantsTable.productId, id));
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

export default router;
