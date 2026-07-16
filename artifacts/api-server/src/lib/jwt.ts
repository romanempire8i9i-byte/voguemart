import jwt from "jsonwebtoken";

const SECRET = process.env.SESSION_SECRET ?? "vogue-mart-secret-fallback";

export interface JwtPayload {
  id: number;
  email: string;
  role: "customer" | "admin";
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, SECRET) as JwtPayload;
}
