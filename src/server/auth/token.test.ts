import { SignJWT } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/features/auth/safeRedirect";
import { sessionExpiry, signSessionToken, verifySessionToken } from "./token";
import { hashPassword, verifyPassword } from "./password";

beforeAll(() => {
  process.env.SESSION_SECRET = "kunci-uji-coba-yang-panjangnya-lebih-dari-32";
});

describe("token sesi", () => {
  it("token yang dibuat bisa dibaca kembali", async () => {
    const token = await signSessionToken({ userId: "u1", role: "KASIR" }, sessionExpiry(false));
    expect(await verifySessionToken(token)).toEqual({ userId: "u1", role: "KASIR" });
  });

  it("token kedaluwarsa ditolak", async () => {
    const token = await signSessionToken({ userId: "u1", role: "ADMIN" }, new Date(Date.now() - 1000));
    expect(await verifySessionToken(token)).toBeNull();
  });

  it("token yang diubah (role dipalsukan) ditolak", async () => {
    const token = await signSessionToken({ userId: "u1", role: "KASIR" }, sessionExpiry(false));
    const [header, , signature] = token.split(".");
    const fakePayload = Buffer.from(JSON.stringify({ sub: "u1", role: "ADMIN", exp: 9999999999 })).toString("base64url");
    expect(await verifySessionToken(`${header}.${fakePayload}.${signature}`)).toBeNull();
  });

  it("token dari kunci lain ditolak", async () => {
    const foreign = await new SignJWT({ role: "ADMIN" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("u1")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("kunci-lain-yang-juga-panjangnya-32-karakter"));
    expect(await verifySessionToken(foreign)).toBeNull();
  });

  it("kosong atau sampah dianggap belum login", async () => {
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("bukan.token.jwt")).toBeNull();
  });

  it("'Ingat saya' membuat sesi 30 hari, biasa 12 jam", () => {
    const now = new Date("2026-12-13T00:00:00Z");
    expect(sessionExpiry(false, now).toISOString()).toBe("2026-12-13T12:00:00.000Z");
    expect(sessionExpiry(true, now).toISOString()).toBe("2027-01-12T00:00:00.000Z");
  });
});

describe("password", () => {
  it("hash bukan password asli dan bisa dicocokkan", async () => {
    const hash = await hashPassword("Bengkel123");
    expect(hash).not.toContain("Bengkel123");
    expect(await verifyPassword("Bengkel123", hash)).toBe(true);
    expect(await verifyPassword("bengkel123", hash)).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("menerima halaman internal", () => {
    expect(safeRedirectPath("/work-order?status=ANTRE")).toBe("/work-order?status=ANTRE");
  });
  it("menolak situs luar dan nilai aneh", () => {
    expect(safeRedirectPath("https://jahat.example")).toBe("/beranda");
    expect(safeRedirectPath("//jahat.example")).toBe("/beranda");
    expect(safeRedirectPath("/\\jahat.example")).toBe("/beranda");
    expect(safeRedirectPath(null)).toBe("/beranda");
    expect(safeRedirectPath("/login")).toBe("/beranda");
  });
});
