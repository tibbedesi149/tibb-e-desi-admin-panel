import { listProducts } from '@/app/actions/data';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { AddProduct, ProductBrowser } from '@/components/ProductControls';
import { ErrorNotice } from '@/components/ui/parts';

export default async function ProductsPage() {
  const result = await listProducts();
  return (
    <>
      <AdminHeader title="Products and stock" subtitle="Changes reach the website within about a minute." action={<AddProduct />} />
      {result.ok ? (
        <div className="px-5 py-4 md:px-8"><ProductBrowser products={result.data} /></div>
      ) : (
        <ErrorNotice message={result.error} />
      )}
    </>
  );
}
