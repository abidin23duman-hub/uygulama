"use client";
import { useActionState } from "react";
import { createResetLink, type ResetLinkState } from "./actions";

export function ResetLinkButton({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState<ResetLinkState, FormData>(createResetLink, {});
  return (
    <form action={action}>
      <input type="hidden" name="userId" value={userId} />
      <button className="ghost" type="submit" disabled={pending}>Şifre bağlantısı</button>
      {state.error && <b className="dn">{state.error}</b>}
      {state.link && <div className="keybox" role="status"><b>24 saat geçerli, tek kullanımlık. Yalnızca bu kişiye gönderin.</b><code>{state.link}</code></div>}
    </form>
  );
}
