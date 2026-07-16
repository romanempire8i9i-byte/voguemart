import { Router } from "express";
import { db } from "@workspace/db";
import { messagesTable } from "@workspace/db";

const router: Router = Router();

router.post("/contact", async (req, res): Promise<void> => {
  const { name, email, subject, message } = req.body as {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  };
  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }
  await db.insert(messagesTable).values({ name, email, subject, message });
  res.status(201).json({ message: "Your message has been sent. We will get back to you soon." });
});

export default router;
