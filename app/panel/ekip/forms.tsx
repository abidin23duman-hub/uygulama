"use client";
import { useActionState, useState } from "react";
import { createInvite, type InviteState } from "./actions";

export function InviteForm({ canOwner }: { canOwner: boolean }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(createInvite, {});
  const [copied, setCopied] = useState(false);
  return (
    <form action={action} className="file">
      <div className="fgrid">
        <label>E-posta<input id="inv-email" name="email" type="email" defaultValue={state.link ? "" : state.email} required /></label>
        <label>Rol<select id="inv-role" name="role" key={state.role ?? "viewer"} defaultValue={state.role ?? "viewer"}>
          {canOwner && <option value="owner">Sahip</option>}
          <option value="manager">Yönetici</option>
          <option value="field">Saha personeli</option>
          <option value="viewer">İzleyici</option>
        </select></label>
      </div>
      <div className="acts"><button type="submit" disabled={pending}>{pending ? "Oluşturuluyor…" : "Davet oluştur"}</button></div>
      {state.error && <b className="dn">{state.error}</b>}
      {state.link && (
        <div className="keybox" role="status">
          <b>{state.email} için davet bağlantısı hazır. 7 gün geçerli, tek kullanımlık.</b>
          <code id="inv-link">{state.link}</code>
          <p className="hint">Bağlantıyı e-posta veya WhatsApp ile gönderin. Kişi bağlantıyı açıp şifresini belirleyerek katılır.</p>
          <button type="button" className="ghost" onClick={() => navigator.clipboard?.writeText(state.link!).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Kopyalandı" : "Bağlantıyı kopyala"}</button>
        </div>
      )}
    </form>
  );
}

export function RoleSelect({ userId, role, action }: { userId: string; role: string; action: (f: FormData) => void }) {
  return (
    <form action={action}>
      <input type="hidden" name="userId" value={userId} />
      <select key={role} name="role" defaultValue={role} aria-label="Rol" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        <option value="owner">Sahip</option>
        <option value="manager">Yönetici</option>
        <option value="field">Saha personeli</option>
        <option value="viewer">İzleyici</option>
      </select>
    </form>
  );
}
