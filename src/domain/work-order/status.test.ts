import { describe, expect, it } from "vitest";
import { TransisiStatusTidakSahError } from "../errors";
import { assertTransition, canTransition, toKanbanColumn } from "./status";

describe("transisi status work order", () => {
  it("mengizinkan alur utama Antre → Tunggu ACC → Dikerjakan → Selesai", () => {
    expect(canTransition("ANTRE", "TUNGGU_ACC")).toBe(true);
    expect(canTransition("TUNGGU_ACC", "DIKERJAKAN")).toBe(true);
    expect(canTransition("DIKERJAKAN", "SELESAI")).toBe(true);
  });

  it("menolak lompat status dan mundur", () => {
    expect(() => assertTransition("ANTRE", "SELESAI")).toThrow(TransisiStatusTidakSahError);
    expect(() => assertTransition("SELESAI", "DIKERJAKAN")).toThrow("Status tidak bisa diubah dari Selesai ke Dikerjakan");
  });

  it("pembatalan hanya sebelum selesai", () => {
    expect(canTransition("DIKERJAKAN", "DIBATALKAN")).toBe(true);
    expect(canTransition("SELESAI", "DIBATALKAN")).toBe(false);
  });
});

describe("kolom kanban", () => {
  it("WO selesai yang belum dibayar tetap di kolom Selesai", () => {
    expect(toKanbanColumn("SELESAI", "BELUM_BAYAR")).toBe("SELESAI");
  });
  it("WO masuk Lunas hanya bila selesai dan sudah dibayar", () => {
    expect(toKanbanColumn("SELESAI", "LUNAS")).toBe("LUNAS");
  });
  it("WO dibatalkan tidak tampil", () => {
    expect(toKanbanColumn("DIBATALKAN", "BELUM_BAYAR")).toBeNull();
  });
});
