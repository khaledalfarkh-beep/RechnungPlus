import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { tenantDb, type User } from "./db";
import { createSession, deleteSession, getSessionUser } from "./data";
import type Database from "better-sqlite3";

const COOKIE = "rp_session";
const SESSION_DAYS = 14;

export async function currentTenant(): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "";
  const base = process.env.RP_BASE_DOMAIN;
  if (base && host.endsWith(`.${base}`)) {
    return host.slice(0, -(base.length + 1)).split(".")[0];
  }
  return process.env.RP_TENANT ?? "demo";
}

export interface Session {
  db: Database.Database;
  tenant: string;
  user: User;
}

export async function getSession(): Promise<Session | null> {
  const tenant = await currentTenant();
  const db = tenantDb(tenant);
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const user = getSessionUser(db, token);
  if (!user) return null;
  return { db, tenant, user };
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function startSession(db: Database.Database, userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  createSession(db, userId, token, expires.toISOString().replace("T", " ").slice(0, 19));
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires,
    path: "/",
  });
}

export async function endSession(): Promise<void> {
  const tenant = await currentTenant();
  const db = tenantDb(tenant);
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) deleteSession(db, token);
  jar.delete(COOKIE);
}
