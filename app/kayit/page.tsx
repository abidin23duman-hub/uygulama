import type { Metadata } from "next";
import { RegisterForm } from "./form";

export const metadata: Metadata = { title: "Firma oluştur" };

export default function Page() {
  return (
    <div className="auth">
      <RegisterForm />
    </div>
  );
}
