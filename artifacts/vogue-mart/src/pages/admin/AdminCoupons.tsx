import { useState } from 'react';
import { useListCoupons, useCreateCoupon, useUpdateCoupon, useDeleteCoupon } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface CouponForm {
  code: string;
  discount: string;
  discountType: string;
  minOrder: string;
  maxUses: string;
  expiresAt: string;
  isActive: boolean;
}

const emptyForm: CouponForm = { code: '', discount: '', discountType: 'percentage', minOrder: '', maxUses: '', expiresAt: '', isActive: true };

export default function AdminCoupons() {
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState<CouponForm>(emptyForm);

  const { data: coupons, isLoading } = useListCoupons();
  const createCoupon = useCreateCoupon();
  const updateCoupon = useUpdateCoupon();
  const deleteCoupon = useDeleteCoupon();

  const openAdd = () => { setEditId(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c: any) => {
    setEditId(c.id);
    setForm({
      code: c.code, discount: String(c.discount), discountType: c.discountType,
      minOrder: c.minOrder != null ? String(c.minOrder) : '',
      maxUses: c.maxUses != null ? String(c.maxUses) : '',
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '',
      isActive: c.isActive,
    });
    setShowModal(true);
  };

  const handleSave = () => {
    if (!form.code || !form.discount) { toast.error('Code and discount are required'); return; }
    const payload = {
      code: form.code.toUpperCase(),
      discount: parseFloat(form.discount),
      discountType: form.discountType,
      minOrder: form.minOrder ? parseFloat(form.minOrder) : undefined,
      maxUses: form.maxUses ? parseInt(form.maxUses) : undefined,
      expiresAt: form.expiresAt || undefined,
      isActive: form.isActive,
    };
    if (editId !== null) {
      updateCoupon.mutate({ id: editId, data: payload }, {
        onSuccess: () => { toast.success('Coupon updated'); setShowModal(false); },
        onError: () => toast.error('Failed to update coupon'),
      });
    } else {
      createCoupon.mutate({ data: payload }, {
        onSuccess: () => { toast.success('Coupon created'); setShowModal(false); },
        onError: () => toast.error('Failed to create coupon'),
      });
    }
  };

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteCoupon.mutate({ id: deleteId }, {
      onSuccess: () => { toast.success('Coupon deleted'); setDeleteId(null); },
      onError: () => toast.error('Failed to delete coupon'),
    });
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-8">
        <h1 className="font-display text-4xl font-bold">Coupons</h1>
        <Button onClick={openAdd} className="bg-primary text-primary-foreground gap-2">
          <Plus className="h-4 w-4" /> Add Coupon
        </Button>
      </div>

      <div className="bg-card border border-card-border p-6">
        {isLoading ? (
          <div className="space-y-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !coupons || coupons.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No coupons yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-3 font-semibold">Code</th>
                  <th className="pb-3 font-semibold">Discount</th>
                  <th className="pb-3 font-semibold">Min Order</th>
                  <th className="pb-3 font-semibold">Usage</th>
                  <th className="pb-3 font-semibold">Expires</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-3 font-mono font-bold text-primary">{c.code}</td>
                    <td className="py-3">
                      {c.discountType === 'percentage' ? `${c.discount}%` : `$${Number(c.discount).toFixed(2)}`}
                    </td>
                    <td className="py-3">{c.minOrder ? `$${Number(c.minOrder).toFixed(2)}` : '—'}</td>
                    <td className="py-3">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                    <td className="py-3 text-muted-foreground">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-3">
                      <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                        c.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)} className="h-8 w-8">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(c.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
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

      {/* Add/Edit Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editId ? 'Edit Coupon' : 'Add Coupon'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Code *</Label>
              <Input value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" />
            </div>
            <div>
              <Label>Discount *</Label>
              <Input type="number" value={form.discount} onChange={(e) => setForm(f => ({ ...f, discount: e.target.value }))} placeholder="20" />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.discountType} onValueChange={(v) => setForm(f => ({ ...f, discountType: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Min Order ($)</Label>
              <Input type="number" value={form.minOrder} onChange={(e) => setForm(f => ({ ...f, minOrder: e.target.value }))} placeholder="0" />
            </div>
            <div>
              <Label>Max Uses</Label>
              <Input type="number" value={form.maxUses} onChange={(e) => setForm(f => ({ ...f, maxUses: e.target.value }))} placeholder="Unlimited" />
            </div>
            <div className="col-span-2">
              <Label>Expires At</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm(f => ({ ...f, expiresAt: e.target.value }))} />
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm(f => ({ ...f, isActive: e.target.checked }))} />
              <Label htmlFor="isActive">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave} className="bg-primary text-primary-foreground">
              {editId ? 'Save' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Coupon?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the coupon.</AlertDialogDescription>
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
