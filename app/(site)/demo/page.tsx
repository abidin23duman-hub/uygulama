import type { Metadata } from "next";
import { DemoSection } from "../parts";

export const metadata: Metadata = { title: "Demo isteyin", description: "Pusula'yı kendi sektörünüzde ve verinizle görmek için demo talebi bırakın." };

export default function Demo() {
  return <div style={{ paddingTop: 8 }}><DemoSection id="form" title="Demo isteyin" /></div>;
}
