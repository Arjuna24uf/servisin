"use client";

import { ArrowRight, Eye, EyeOff, Lock, Mail, TriangleAlert } from "lucide-react";
import { useActionState, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { validateField } from "@/domain/validation";
import { loginAction, type LoginState } from "./actions";

type FieldName = "email" | "password";

/**
 * Form login. Validasi regex yang sama dipakai di browser (cepat, untuk
 * pengguna) dan di server action (wajib, untuk keamanan).
 */
export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, undefined);
  const [values, setValues] = useState({ email: state?.email ?? "", password: "" });
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);

  /** Pesan error sebuah kolom: dari browser bila sudah disentuh, atau dari server. */
  const errorFor = (field: FieldName): string | undefined => {
    if (touched[field]) {
      const result = validateField(field, values[field]);
      return result.valid ? undefined : result.message;
    }
    return state?.fieldErrors?.[field];
  };

  /** Apakah kolom sudah disentuh dan isinya lolos regex. */
  const isValid = (field: FieldName): boolean => touched[field] && validateField(field, values[field]).valid;

  /** Cegah kirim ke server bila format masih salah; tampilkan semua error. */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const invalid = (["email", "password"] as const).some((field) => !validateField(field, values[field]).valid);
    if (invalid) {
      event.preventDefault();
      setTouched({ email: true, password: true });
    }
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-1">
      {next && <input type="hidden" name="next" value={next} />}

      {state?.message && (
        <div role="alert" className="mb-3 flex items-start gap-2.5 rounded-control border border-danger/30 bg-danger-soft px-3.5 py-3 text-sm text-danger-strong">
          <TriangleAlert className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <p>{state.message}</p>
        </div>
      )}

      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        placeholder="nama@bengkel.com"
        leadingIcon={<Mail />}
        value={values.email}
        onChange={(event) => setValues((v) => ({ ...v, email: event.target.value }))}
        onBlur={() => values.email && setTouched((t) => ({ ...t, email: true }))}
        error={errorFor("email")}
        valid={isValid("email")}
        disabled={pending}
      />

      <TextField
        label="Password"
        name="password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Minimal 8 karakter"
        leadingIcon={<Lock />}
        value={values.password}
        onChange={(event) => setValues((v) => ({ ...v, password: event.target.value }))}
        onBlur={() => values.password && setTouched((t) => ({ ...t, password: true }))}
        error={errorFor("password")}
        valid={isValid("password")}
        disabled={pending}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="grid size-8 place-items-center rounded-[8px] text-muted hover:bg-neutral-soft hover:text-ink"
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
          </button>
        }
      />

      <div className="mb-5 flex items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-ink">
          <input type="checkbox" name="remember" className="size-4 rounded accent-teal-strong" disabled={pending} />
          Ingat saya
        </label>
        <span className="text-muted">Lupa password? Hubungi admin.</span>
      </div>

      <Button
        type="submit"
        size="lg"
        loading={pending}
        loadingText="Memeriksa..."
        className="h-12 w-full bg-linear-to-r from-[#ea7d18] to-[#f4942a] text-[15px] font-bold shadow-[0_8px_20px_-6px_rgb(234_125_24/0.55)] hover:from-[#d66d0e] hover:to-[#e5841d]"
      >
        <span className="inline-flex items-center justify-center gap-2">
          <span>Masuk</span>
          <ArrowRight className="size-4.5" aria-hidden />
        </span>
      </Button>
    </form>
  );
}
