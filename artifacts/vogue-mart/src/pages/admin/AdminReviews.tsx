import { useState } from 'react';
import { useListAdminReviews, useApproveReview, useDeleteReview } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

export default function AdminReviews() {
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: reviews, isLoading } = useListAdminReviews();
  const approveReview = useApproveReview();
  const deleteReview = useDeleteReview();

  const handleApprove = (id: number) => {
    approveReview.mutate(
      { id },
      {
        onSuccess: () => toast.success('Review approved'),
        onError: () => toast.error('Failed to approve review'),
      }
    );
  };

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteReview.mutate(
      { id: deleteId },
      {
        onSuccess: () => { toast.success('Review deleted'); setDeleteId(null); },
        onError: () => toast.error('Failed to delete review'),
      }
    );
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-4xl font-bold mb-8">Reviews</h1>

      <div className="bg-card border border-card-border">
        {isLoading ? (
          <div className="p-6 space-y-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : !reviews || reviews.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No reviews yet</p>
        ) : (
          <div className="divide-y">
            {reviews.map((r) => (
              <div key={r.id} className="p-6 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1 flex-wrap">
                    <span className="font-semibold">{(r as any).userName || 'Anonymous'}</span>
                    <span className="text-xs text-muted-foreground">Product #{r.productId}</span>
                    <span className={cn(
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      r.approved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    )}>
                      {r.approved ? 'Approved' : 'Pending'}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex gap-0.5 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={cn('h-4 w-4', i < r.rating ? 'fill-primary text-primary' : 'text-muted-foreground')} />
                    ))}
                  </div>
                  {r.review && <p className="text-sm text-muted-foreground line-clamp-2">{r.review}</p>}
                </div>
                <div className="flex gap-1 shrink-0">
                  {!r.approved && (
                    <Button variant="ghost" size="icon" onClick={() => handleApprove(r.id)} className="h-8 w-8 text-green-600 hover:text-green-600">
                      <CheckCircle className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => setDeleteId(r.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the review.</AlertDialogDescription>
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
