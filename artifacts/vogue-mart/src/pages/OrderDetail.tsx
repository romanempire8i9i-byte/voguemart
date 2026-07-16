import { useEffect } from 'react';
import { Link, useParams, useLocation } from 'wouter';
import { useGetOrder } from '@workspace/api-client-react';
import { useAuth } from '@/context/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const ORDER_STEPS = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  packed: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
};

export default function OrderDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const orderId = Number(params.id);
  const { data: order, isLoading } = useGetOrder(orderId);

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/login');
    }
  }, [isAuthenticated, setLocation]);

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <Skeleton className="h-10 w-64 mb-8" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Order not found</h1>
        <Link href="/orders">
          <button className="bg-primary text-primary-foreground px-6 py-3">View All Orders</button>
        </Link>
      </div>
    );
  }

  const currentStepIndex = ORDER_STEPS.findIndex((step) => step.key === order.status);
  const isCancelled = order.status === 'cancelled';

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <div className="mb-8">
          <Link href="/orders" className="text-sm text-muted-foreground hover:text-foreground mb-2 inline-block">
            ← Back to Orders
          </Link>
          <h1 className="font-display text-4xl font-bold">Order #{order.id}</h1>
          <p className="text-muted-foreground">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        {/* Order Status Timeline */}
        {!isCancelled && (
          <div className="bg-card border border-card-border p-8 mb-8">
            <h2 className="font-display text-2xl font-bold mb-8">Order Status</h2>

            <div className="relative">
              {/* Progress Line */}
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-border">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${(currentStepIndex / (ORDER_STEPS.length - 1)) * 100}%` }}
                />
              </div>

              {/* Steps */}
              <div className="relative flex justify-between">
                {ORDER_STEPS.map((step, index) => {
                  const isCompleted = index <= currentStepIndex;
                  const isCurrent = index === currentStepIndex;

                  return (
                    <div key={step.key} className="flex flex-col items-center">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all',
                          isCompleted
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'bg-background border-border text-muted-foreground'
                        )}
                      >
                        {isCompleted && <Check className="h-5 w-5" />}
                      </div>
                      <div className={cn(
                        'text-xs mt-2 text-center font-medium',
                        isCurrent ? 'text-foreground' : 'text-muted-foreground'
                      )}>
                        {step.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="bg-destructive/10 border border-destructive p-6 mb-8">
            <Badge className={statusColors.cancelled}>Cancelled</Badge>
            <p className="text-sm mt-2">This order has been cancelled</p>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Order Items */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-card-border p-6">
              <h2 className="font-display text-2xl font-bold mb-6">Order Items</h2>

              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b last:border-0">
                    <div className="w-20 h-20 bg-secondary flex-shrink-0">
                      {item.product?.primaryImage ? (
                        <img
                          src={item.product.primaryImage}
                          alt={item.product?.name || 'Product'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{item.product?.name || 'Product'}</h3>
                      {item.variant && (
                        <p className="text-sm text-muted-foreground mb-1">
                          Size: {item.variant.size} | Color: {item.variant.color}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">Quantity: {item.quantity}</p>
                    </div>

                    <div className="text-right">
                      <div className="font-semibold">${item.price.toFixed(2)}</div>
                      <div className="text-sm text-muted-foreground">
                        ${(item.price * item.quantity).toFixed(2)} total
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary & Shipping */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-card border border-card-border p-6">
              <h2 className="font-display text-xl font-bold mb-4">Order Summary</h2>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-medium">{order.paymentMethod}</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>${order.totalPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Shipping Info */}
            {order.shippingAddress && (
              <div className="bg-card border border-card-border p-6">
                <h2 className="font-display text-xl font-bold mb-4">Shipping Address</h2>
                <p className="text-sm text-muted-foreground whitespace-pre-line">
                  {order.shippingAddress}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
