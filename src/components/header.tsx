import { fmtDayLong, todayTR } from "@/lib/dates";

export function PageHead({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="ph">
      <h1>{title}</h1>
      <div className="sub">{sub} · {fmtDayLong(todayTR())}</div>
    </div>
  );
}
