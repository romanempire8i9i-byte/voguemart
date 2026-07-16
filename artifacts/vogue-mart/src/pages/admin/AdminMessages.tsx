import { useState } from 'react';
import { useListMessages, useDeleteMessage } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function AdminMessages() {
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: messages, isLoading } = useListMessages();
  const deleteMessage = useDeleteMessage();

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteMessage.mutate(
      { id: deleteId },
      {
        onSuccess: () => { toast.success('Message deleted'); setDeleteId(null); },
        onError: () => toast.error('Failed to delete message'),
      }
    );
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-4xl font-bold mb-8">Messages</h1>

      <div className="bg-card border border-card-border">
        {isLoading ? (
          <div className="p-6 space-y-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        ) : !messages || messages.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No messages yet</p>
        ) : (
          <div className="divide-y">
            {messages.map((msg) => (
              <div key={msg.id} className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <span className="font-semibold">{msg.name}</span>
                      <span className="text-sm text-muted-foreground">{msg.email}</span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="font-medium text-sm mb-1">{msg.subject}</p>
                    {expandedId === msg.id ? (
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{msg.message}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground line-clamp-2">{msg.message}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost" size="icon"
                      onClick={() => setExpandedId(expandedId === msg.id ? null : msg.id)}
                      className="h-8 w-8"
                    >
                      {expandedId === msg.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(msg.id)} className="h-8 w-8 text-destructive hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Message?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the message.</AlertDialogDescription>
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
