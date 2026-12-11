import type { Channel } from "@/db/schema";

export const CHANNELS: { id: Channel; label: string; color: string }[] = [
  { id: "zincir", label: "Zincir market", color: "var(--acc)" },
  { id: "yerel", label: "Yerel market", color: "var(--ok)" },
  { id: "horeca", label: "HoReCa", color: "var(--warn)" },
];
export const channelLabel = (c: Channel) => CHANNELS.find((x) => x.id === c)?.label ?? c;
