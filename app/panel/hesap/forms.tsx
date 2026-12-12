"use client";
import { useActionState } from "react";
import { deleteAccount, type DeleteState } from "./actions";

export function DeleteAccountForm({ blocked }: { blocked: boolean }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <form action={action} className="danger">
      <div className="fgrid"><label>Şifreniz<input id="del-password" name="password" type="password" autoComplete="current-password" required disabled={blocked} /></label></div>
      <label className="check"><input id="del-onay" name="onay" type="checkbox" disabled={blocked} /><span>Hesabımın kalıcı olarak silineceğini ve bu işlemin geri alınamayacağını anladım.</span></label>
      {state.error && <b className="dn" role="alert" id="del-err">{state.error}</b>}
      <div className="acts"><button type="submit" disabled={pending || blocked} id="del-btn">{pending ? "Siliniyor…" : "Hesabımı kalıcı olarak sil"}</button></div>
    </form>
  );
}
