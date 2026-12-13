"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Printer,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/domain/money";
import type { TransactionReceiptData } from "@/server/queries/cashier";
import { buildWhatsAppReceiptUrl } from "../validation";

/**
 * Tampilan Nota Transaksi 80mm mengikuti panel tengah-tengah referensi Model A.
 * Mendukung cetak thermal 80mm, Unduh PDF (Save as PDF), dan tautan kirim ke WhatsApp.
 */
export function TransactionReceiptView({
  receipt,
  isNew,
  logoSrc,
}: {
  receipt: TransactionReceiptData;
  isNew: boolean;
  logoSrc: string;
}) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildWhatsAppReceiptUrl({
    workshopName: receipt.workshop.name,
    invoiceNumber: receipt.invoiceNumber,
    workOrderCode: receipt.workOrder?.code ?? null,
    dateLabel: receipt.createdAtLabel,
    plateNumber: receipt.workOrder?.plateNumber ?? null,
    vehicleLabel: receipt.workOrder?.vehicleLabel ?? null,
    customerPhone: receipt.customer?.phone ?? null,
    items: receipt.items.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
    subtotal: receipt.subtotal,
    discount: receipt.discount,
    voucherCode: receipt.voucherCode,
    total: receipt.total,
    paymentMethodLabel: receipt.payment.methodLabel,
    amountReceived: receipt.payment.amountReceived,
    change: receipt.payment.change,
    nextServiceNote: receipt.nextServiceReminder?.summaryText ?? null,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    showToast("Pilih 'Simpan sebagai PDF' pada dialog cetak untuk mengunduh nota 80mm.", "info");
    window.print();
  };

  const handleCopyText = async () => {
    try {
      const encoded = whatsappUrl.split("?text=")[1] ?? "";
      const plainText = decodeURIComponent(encoded);
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      showToast("Ringkasan nota berhasil disalin ke clipboard.", "success");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      showToast("Gagal menyalin teks nota.", "error");
    }
  };

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-4 md:gap-5">
      {/* Header Nota Transaksi (tidak ikut tercetak) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/kasir"
            className="grid size-10 shrink-0 place-items-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-teal hover:bg-teal-soft/50"
            aria-label="Kembali ke Kasir"
          >
            <ArrowLeft className="size-4.5" aria-hidden />
          </Link>
          <div>
            <h1 className="font-heading text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              Nota Transaksi
            </h1>
            <p className="font-mono text-xs font-semibold text-muted">{receipt.invoiceNumber}</p>
          </div>
        </div>

        {receipt.workOrder && (
          <Link
            href={`/work-order/${receipt.workOrder.id}`}
            className={buttonClasses("secondary", "sm", "h-9 text-xs")}
          >
            <ExternalLink className="size-3.5" aria-hidden />
            Detail {receipt.workOrder.code}
          </Link>
        )}
      </div>

      {/* Banner Konfirmasi Pembayaran Berhasil (Model A) */}
      <div className="no-print flex items-center justify-center gap-2.5 rounded-card border border-[#c3e9d3] bg-[#eaf8f0] px-4 py-3 text-center">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white">
          <CheckCircle2 className="size-4.5" aria-hidden />
        </span>
        <div className="text-left">
          <p className="text-sm font-extrabold text-success-strong">
            {isNew ? "Pembayaran berhasil!" : "Transaksi Lunas"}
          </p>
          <p className="text-xs font-medium text-ink/80">
            Transaksi{" "}
            <strong className="font-mono font-bold text-ink">
              {receipt.workOrder ? `${receipt.workOrder.code} (${receipt.invoiceNumber})` : receipt.invoiceNumber}
            </strong>{" "}
            telah diselesaikan.
          </p>
        </div>
      </div>

      {/* Layout 2 Kolom: Kertas Nota 80mm + Tombol Aksi */}
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,340px)_minmax(0,230px)] md:justify-center lg:grid-cols-[minmax(0,360px)_minmax(0,260px)]">
        {/* Kertas Struk Thermal 80mm */}
        <article
          aria-label="Pratinjau Nota 80mm"
          className="receipt-print-area receipt-paper mx-auto w-full max-w-[360px] overflow-hidden rounded-t-[12px] border border-border/90 shadow-[0_12px_32px_-8px_rgb(13_59_64_/_0.14)]"
        >
          <div className="px-5 pt-5 pb-6 font-mono text-[12px] leading-relaxed text-ink">
            {/* Kop Bengkel */}
            <div className="flex flex-col items-center text-center">
              <Image
                src={logoSrc}
                alt="Logo SERVISIN"
                width={108}
                height={70}
                className="h-11 w-auto object-contain"
              />
              <p className="mt-1 font-heading text-sm font-extrabold tracking-tight text-ink">
                {receipt.workshop.name}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">{receipt.workshop.address}</p>
              <p className="text-[11px] text-muted">Telp. {receipt.workshop.phoneFormatted}</p>
            </div>

            <hr className="my-3 border-dashed border-border-strong" />

            <p className="text-center font-heading text-xs font-extrabold tracking-widest text-ink uppercase">
              {receipt.workOrder ? "NOTA SERVIS" : "NOTA PENJUALAN"}
            </p>

            {/* Metadata Nota */}
            <dl className="mt-2.5 grid grid-cols-[88px_1fr] gap-y-0.5 text-[11px]">
              <dt className="text-muted">No. Nota</dt>
              <dd className="font-bold text-ink">: {receipt.invoiceNumber}</dd>
              {receipt.workOrder && (
                <>
                  <dt className="text-muted">No. WO</dt>
                  <dd className="font-bold text-ink">: {receipt.workOrder.code}</dd>
                </>
              )}
              <dt className="text-muted">Tanggal</dt>
              <dd className="text-ink">: {receipt.createdAtLabel}</dd>
              {receipt.workOrder ? (
                <>
                  <dt className="text-muted">Plat</dt>
                  <dd className="font-bold text-ink">: {receipt.workOrder.plateNumber}</dd>
                  <dt className="text-muted">Kendaraan</dt>
                  <dd className="text-ink">: {receipt.workOrder.vehicleLabel}</dd>
                  <dt className="text-muted">KM</dt>
                  <dd className="tabular text-ink">: {receipt.workOrder.odometer.toLocaleString("id-ID")} km</dd>
                </>
              ) : (
                receipt.customer && (
                  <>
                    <dt className="text-muted">Pelanggan</dt>
                    <dd className="text-ink">: {receipt.customer.name}</dd>
                  </>
                )
              )}
            </dl>

            <hr className="my-3 border-dashed border-border-strong" />

            {/* Daftar Item */}
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-dashed border-border-strong text-muted">
                  <th className="pb-1.5 text-left font-semibold">Item</th>
                  <th className="pb-1.5 text-center font-semibold">Qty</th>
                  <th className="pb-1.5 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {receipt.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-1.5 pr-2 align-top">
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="tabular text-[10px] text-muted">@{formatRupiah(item.unitPrice)}</p>
                    </td>
                    <td className="tabular py-1.5 px-1 text-center align-top text-ink">
                      {item.quantity}
                    </td>
                    <td className="tabular py-1.5 text-right align-top font-semibold text-ink">
                      {formatRupiah(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <hr className="my-3 border-dashed border-border-strong" />

            {/* Ringkasan Nominal */}
            <div className="flex flex-col gap-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="tabular font-semibold text-ink">{formatRupiah(receipt.subtotal)}</span>
              </div>
              {receipt.discount > 0 && (
                <div className="flex justify-between text-success-strong">
                  <span>Diskon{receipt.voucherCode ? ` (${receipt.voucherCode})` : ""}</span>
                  <span className="tabular font-semibold">- {formatRupiah(receipt.discount)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between border-t border-dashed border-border-strong pt-1.5 text-xs font-extrabold text-ink">
                <span>Total</span>
                <span className="tabular">{formatRupiah(receipt.total)}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-muted">Bayar ({receipt.payment.methodLabel})</span>
                <span className="tabular text-ink">{formatRupiah(receipt.payment.amountReceived)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Kembalian</span>
                <span className="tabular font-semibold text-ink">{formatRupiah(receipt.payment.change)}</span>
              </div>
              {receipt.payment.reference && (
                <div className="flex justify-between text-[10px] text-muted">
                  <span>Ref</span>
                  <span className="font-semibold text-ink">{receipt.payment.reference}</span>
                </div>
              )}
            </div>

            <hr className="my-3 border-dashed border-border-strong" />

            {/* Footer Kasir & Pengingat Servis */}
            <div className="space-y-1 text-[10.5px] text-muted">
              <p>
                Kasir: <strong className="font-semibold text-ink">{receipt.cashierName}</strong>
              </p>
              {receipt.nextServiceReminder && (
                <p>
                  Servis Berikutnya:{" "}
                  <strong className="font-semibold text-ink">{receipt.nextServiceReminder.summaryText}</strong>
                </p>
              )}
              <p className="pt-2 text-center text-[10px] font-medium text-muted">
                Terima kasih telah servis di {receipt.workshop.name}
              </p>
            </div>
          </div>
        </article>

        {/* Tombol Aksi Nota (Model A) */}
        <div className="no-print flex flex-col gap-2.5 lg:pt-4">
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="h-11 w-full justify-center"
            onClick={handlePrint}
            icon={<Printer className="size-4" aria-hidden />}
          >
            Cetak Nota
          </Button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses(
              "secondary",
              "lg",
              "h-11 w-full justify-center border-[#128c7e]/35 text-[#127267] hover:bg-[#eaf8f3]",
            )}
          >
            <MessageCircle className="size-4" aria-hidden />
            Kirim ke WhatsApp
          </a>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-11 w-full justify-center"
            onClick={handleDownloadPdf}
            icon={<Download className="size-4" aria-hidden />}
          >
            Unduh PDF
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="h-11 w-full justify-center"
            onClick={handleCopyText}
            icon={copied ? <Check className="size-4 text-success-strong" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          >
            {copied ? "Tersalin!" : "Salin Teks Nota"}
          </Button>

          <Link
            href="/kasir"
            className={buttonClasses("secondary", "lg", "mt-1 h-11 w-full justify-center bg-canvas/70")}
          >
            <Check className="size-4 text-success-strong" aria-hidden />
            Selesai
          </Link>
        </div>
      </div>
    </div>
  );
}
