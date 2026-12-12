import Shell from "../../ui/Shell";
import { registry, categories } from "../../registry";
export function generateStaticParams() {
  return [...registry.map((t) => t.id), ...categories.map((c) => c.id)].map(
    (slug) => ({ slug }),
  );
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <Shell slug={(await params).slug} />;
}
