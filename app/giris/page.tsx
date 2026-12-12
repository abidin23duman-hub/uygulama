import type { Metadata } from "next";
import { isApp } from "@/lib/auth";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Giriş" };

export default async function Page() {
  return (
    <div className="auth">
      <LoginForm signup={!(await isApp())} demo={process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGIN === "1"} />
    </div>
  );
}
