"use client";
import { useActionState } from "react";
import { resetPassword, type ResetState } from "./actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPassword, {});
  return (
    <form action={action} style={{ display: "grid", gap: 14 }}>
      <input type="hidden" name="token" value={token} />
      <label>Yeni şifre (en az 8 karakter)<input id="password" name="password" type="password" autoComplete="new-password" required /></label>
      <label>Yeni şifre tekrar<input id="password2" name="password2" type="password" autoComplete="new-password" required /></label>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : "Şifreyi değiştir"}</button>
    </form>
  );
}
