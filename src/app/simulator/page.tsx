import { PageHeader } from "@/components/ui";
import { Simulator } from "@/components/simulator";

export const metadata = { title: "Simulator" };

export default function SimulatorPage() {
  return (
    <>
      <PageHeader
        eyebrow="What-if analysis / model v1"
        title="Simulator"
        subtitle="Compare pit timing under explicit, bounded assumptions. Deterministic calculations only; no race prediction and no hidden randomness."
      />
      <Simulator />
    </>
  );
}
