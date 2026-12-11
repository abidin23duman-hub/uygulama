import type { Metadata } from "next";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Giriş" };

export default function Page() {
  return (
    <div className="auth">
      <LoginForm demo={process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGIN === "1"} />
    </div>
  );
}
