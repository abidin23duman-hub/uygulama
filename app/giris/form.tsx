"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, type LoginState } from "../actions";

export function LoginForm({ demo, signup }: { demo: boolean; signup: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action}>
      <h1>Pusula</h1>
      <p className="hint">Distribütörler için günlük yönetim paneli</p>
      <label>E-posta<input id="email" name="email" type="email" autoComplete="username" defaultValue={state.email} required /></label>
      <label>Şifre<input id="password" name="password" type="password" autoComplete="current-password" required /></label>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      {signup ? <p className="hint">Hesabınız yok mu? <Link href="/kayit">Firmanızı oluşturun</Link></p> : <p className="hint">Hesabınızı firma yöneticiniz oluşturur veya davet eder.</p>}
      {demo && <p className="hint">Demo: patron@pusula.demo / demo1234 (farklı sektörlerden altı firmaya erişir)</p>}
    </form>
  );
}
