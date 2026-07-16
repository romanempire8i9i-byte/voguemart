import { useState } from 'react';
import { useListCustomers, useUpdateCustomer, useDeleteCustomer } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

export default function AdminCustomers() {
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: customers, isLoading } = useListCustomers({ search: search || undefined });
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const handleToggleActive = (id: number, current: boolean) => {
    updateCustomer.mutate(
      { id, data: { isActive: !current } },
      {
        onSuccess: () => toast.success(`Customer ${current ? 'deactivated' : 'activated'}`),
        onError: () => toast.error('Failed to update customer'),
      }
    );
  };

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteCustomer.mutate(
      { id: deleteId },
      {
        onSuccess: () => { toast.success('Customer deleted'); setDeleteId(null); },
        onError: () => toast.error('Failed to delete customer'),
      }
    );
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-4xl font-bold mb-8">Customers</h1>

      <div className="bg-card border border-card-border p-6">
        <Input
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-6 max-w-sm"
        />

        {isLoading ? (
          <div className="space-y-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !customers || customers.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No customers found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Phone</th>
                  <th className="pb-3 font-semibold">Joined</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-3">
                      <div>
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.email}</p>
                      </div>
                    </td>
                    <td className="py-3 text-muted-foreground">{c.phone || '—'}</td>
                    <td className="py-3 text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <span className={cn(
                        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                        c.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      )}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost" size="icon"
                          onClick={() => handleToggleActive(c.id, c.isActive)}
                          className="h-8 w-8"
                          title={c.isActive ? 'Deactivate' : 'Activate'}
                        >
                          {c.isActive ? <UserX className="h-4 w-4 text-orange-500" /> : <UserCheck className="h-4 w-4 text-green-500" />}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(c.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Customer?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the customer account.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
