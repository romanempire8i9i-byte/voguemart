import { useState } from 'react';
import { Link } from 'wouter';
import { useListProducts, useDeleteProduct, ListProductsParams } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function AdminProducts() {
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const filters: ListProductsParams = {
    search: search || undefined,
    page: 1,
    limit: 50,
  };

  const { data: productsData, isLoading } = useListProducts(filters);
  const deleteProduct = useDeleteProduct();

  const handleDelete = () => {
    if (deleteId === null) return;

    deleteProduct.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          toast.success('Product deleted');
          setDeleteId(null);
        },
        onError: () => {
          toast.error('Failed to delete product');
        },
      }
    );
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-4xl font-bold">Products</h1>
        <Link href="/admin/products/new">
          <Button className="bg-primary text-primary-foreground gap-2">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </Link>
      </div>

      <div className="bg-card border border-card-border p-6">
        <Input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-6"
          data-testid="input-search-admin-products"
        />

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : productsData && productsData.products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-sm">
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Brand</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Price</th>
                  <th className="pb-3 font-semibold">Stock</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {productsData.products.map((product) => (
                  <tr key={product.id} className="border-b last:border-0" data-testid={`row-product-${product.id}`}>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-secondary flex-shrink-0">
                          {product.primaryImage ? (
                            <img src={product.primaryImage} alt={product.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full" />
                          )}
                        </div>
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </td>
                    <td className="py-3 text-sm text-muted-foreground">{product.brand || '-'}</td>
                    <td className="py-3 text-sm">{product.categoryName}</td>
                    <td className="py-3 font-semibold">${product.price.toFixed(2)}</td>
                    <td className="py-3">
                      {product.totalStock !== undefined && product.totalStock < 10 ? (
                        <span className="text-destructive">{product.totalStock}</span>
                      ) : (
                        <span>{product.totalStock}</span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" disabled data-testid={`button-edit-${product.id}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(product.id)}
                          data-testid={`button-delete-${product.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">No products found</div>
        )}
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
