import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, adminsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken } from "../lib/jwt.js";

const router: Router = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const { name, email, password, phone } = req.body as Record<string, string>;
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required" });
    return;
  }
  const existing = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email is already registered" });
    return;
  }
  const hashed = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(usersTable)
    .values({ name, email, password: hashed, phone: phone || null })
    .returning();
  const token = signToken({ id: user.id, email: user.email, role: "customer" });
  res.status(201).json({
    token,
    role: "customer",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as Record<string, string>;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  // Check admins first
  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.email, email));
  if (admin) {
    const valid = await bcrypt.compare(password, admin.password);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signToken({ id: admin.id, email: admin.email, role: "admin" });
    res.json({
      token,
      role: "admin",
      user: {
        id: admin.id,
        name: admin.username,
        email: admin.email,
        phone: null,
        isActive: true,
        createdAt: admin.createdAt,
      },
    });
    return;
  }

  // Fall back to customers
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({ id: user.id, email: user.email, role: "customer" });
  res.json({
    token,
    role: "customer",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  });
});

router.post("/auth/admin/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as Record<string, string>;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }
  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.email, email));
  if (!admin) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, admin.password);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({ id: admin.id, email: admin.email, role: "admin" });
  res.json({
    token,
    role: "admin",
    user: {
      id: admin.id,
      name: admin.username,
      email: admin.email,
      phone: null,
      isActive: true,
      createdAt: admin.createdAt,
    },
  });
});

export default router;
