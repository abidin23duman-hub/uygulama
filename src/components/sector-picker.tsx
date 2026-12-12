import { SECTOR_IDS, SECTORS } from "@/lib/sectors";

/** Sektör seçimi: açıklamalı radyo kartları. Telefonda tek sütun. */
export function SectorPicker({ value, name = "sector" }: { value?: string; name?: string }) {
  return (
    <fieldset className="sectors">
      <legend>Sektör</legend>
      {SECTOR_IDS.map((id) => (
        <label key={id}>
          <input type="radio" name={name} value={id} defaultChecked={value === id} required />
          <span><b>{SECTORS[id].label}</b><small>{SECTORS[id].desc}</small></span>
        </label>
      ))}
    </fieldset>
  );
}
