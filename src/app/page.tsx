import evalData from "@/data/eval-results.json";
import { SabhaApp } from "@/components/SabhaApp";
import type { EvalBenchmarkReport } from "@/lib/types";

export default function HomePage() {
  return <SabhaApp evalReport={evalData as EvalBenchmarkReport} />;
}
