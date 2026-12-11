"use client";
import { useActionState } from "react";
import { acceptInvite, type AcceptState } from "./actions";

export function AcceptForm({ token, existing }: { token: string; existing: boolean }) {
  const [state, action, pending] = useActionState<AcceptState, FormData>(acceptInvite, {});
  return (
    <form action={action} style={{ display: "grid", gap: 14 }}>
      <input type="hidden" name="token" value={token} />
      {!existing && <label>Adınız soyadınız<input id="name" name="name" autoComplete="name" defaultValue={state.name} required /></label>}
      <label>{existing ? "Şifreniz" : "Şifre (en az 8 karakter)"}<input id="password" name="password" type="password" autoComplete={existing ? "current-password" : "new-password"} required /></label>
      {!existing && <label>Şifre tekrar<input id="password2" name="password2" type="password" autoComplete="new-password" required /></label>}
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Katılınıyor…" : existing ? "Giriş yap ve katıl" : "Hesap oluştur ve katıl"}</button>
    </form>
  );
}
