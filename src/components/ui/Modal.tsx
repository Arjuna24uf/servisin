"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

/**
 * Dialog modal berbasis elemen `<dialog>` bawaan browser: fokus terkunci di
 * dalam modal dan tombol Esc menutupnya secara otomatis.
 */
export function Modal({ open, onClose, title, children, footer, wide = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
      aria-labelledby="modal-title"
      className={[
        "m-auto max-h-[90dvh] overflow-hidden rounded-card border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-navy/50",
        wide ? "w-[min(94vw,600px)]" : "w-[min(94vw,480px)]",
      ].join(" ")}
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <h2 id="modal-title" className="font-heading text-lg font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-control text-muted hover:bg-neutral-soft" aria-label="Tutup">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 text-sm">{children}</div>
        {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-4">{footer}</div>}
      </div>
    </dialog>
  );
}
