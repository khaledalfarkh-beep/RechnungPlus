import { AppShell } from "@/components/AppShell";
import { ProductForm } from "@/components/ProductForm";
import { requireSession } from "@/lib/session";
export default async function NewProductPage() {
  const session = await requireSession();
  return (
    <AppShell session={session} active="artikel">
      <p className="font-mono text-xs uppercase tracking-widest text-muted">Stammdaten</p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-semibold tracking-tight">Artikel anlegen</h1>
      <ProductForm />
    </AppShell>
  );
}
