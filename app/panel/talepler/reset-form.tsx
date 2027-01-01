"use client";
import { useActionState } from "react";
import { supportResetLink, type SupportResetState } from "./actions";

export function SupportResetForm() {
  const [state, action, pending] = useActionState<SupportResetState, FormData>(supportResetLink, {});
  return (
    <form action={action} className="file">
      <div className="fgrid">
        <label>Kullanıcının e-postası<input name="email" type="email" required /></label>
        <label>Destek anahtarı<input name="key" type="password" autoComplete="off" required /></label>
      </div>
      <div className="acts"><button type="submit" disabled={pending}>Şifre bağlantısı oluştur</button></div>
      {state.error && <b className="dn" role="alert">{state.error}</b>}
      {state.link && <div className="keybox" role="status"><b>24 saat geçerli, tek kullanımlık.</b><code>{state.link}</code></div>}
    </form>
  );
}
