import Link from "next/link";

export function LegalLinks({ className }: { className?: string }) {
  return (
    <p className={"hint " + (className ?? "")}>
      <Link href="/gizlilik">Gizlilik ve KVKK</Link> · <Link href="/kosullar">Kullanım koşulları</Link>
    </p>
  );
}
