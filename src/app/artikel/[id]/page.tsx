import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ProductForm } from "@/components/ProductForm";
import { getProduct } from "@/lib/data";
import { requireSession } from "@/lib/session";
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const product = getProduct(session.db, Number(id));
  if (!product) notFound();
  return (
    <AppShell session={session} active="artikel">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">Stammdaten</p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-semibold tracking-tight">{product.name}</h1>
      <ProductForm product={product} />
    </AppShell>
  );
}
