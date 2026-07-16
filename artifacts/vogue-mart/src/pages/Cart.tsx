import { Link, useLocation } from 'wouter';
import { useGetCart, useUpdateCartItem, useRemoveCartItem, useApplyCoupon, useRemoveCoupon } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';

export default function Cart() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { data: cart, isLoading } = useGetCart();
  const updateCartItem = useUpdateCartItem();
  const removeCartItem = useRemoveCartItem();
  const applyCoupon = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();

  const [couponCode, setCouponCode] = useState('');

  const handleUpdateQuantity = (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;

    updateCartItem.mutate(
      { itemId, data: { quantity: newQuantity } },
      {
        onSuccess: () => {
          toast.success('Cart updated');
        },
        onError: () => {
          toast.error('Failed to update cart');
        },
      }
    );
  };

  const handleRemoveItem = (itemId: number) => {
    removeCartItem.mutate(
      { itemId },
      {
        onSuccess: () => {
          toast.success('Item removed from cart');
        },
        onError: () => {
          toast.error('Failed to remove item');
        },
      }
    );
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    applyCoupon.mutate(
      { data: { code: couponCode } },
      {
        onSuccess: () => {
          toast.success('Coupon applied');
          setCouponCode('');
        },
        onError: () => {
          toast.error('Invalid or expired coupon');
        },
      }
    );
  };

  const handleRemoveCoupon = () => {
    removeCoupon.mutate(undefined, {
      onSuccess: () => {
        toast.success('Coupon removed');
      },
    });
  };

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.error('Please login to proceed');
      setLocation('/login');
      return;
    }
    setLocation('/checkout');
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl font-bold mb-4">Your Cart is Empty</h1>
        <p className="text-muted-foreground mb-8">Add some items to get started</p>
        <Link href="/products">
          <Button size="lg" className="bg-primary text-primary-foreground">
            Continue Shopping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <h1 className="font-display text-4xl font-bold mb-8">Shopping Cart</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="bg-card border border-card-border p-4 flex gap-4" data-testid={`cart-item-${item.id}`}>
                {/* Image */}
                <div className="w-24 h-24 bg-secondary flex-shrink-0">
                  {item.product.primaryImage ? (
                    <img
                      src={item.product.primaryImage}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      No Image
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <Link href={`/products/${item.product.id}`}>
                    <h3 className="font-semibold mb-1 hover:text-primary transition-colors">
                      {item.product.name}
                    </h3>
                  </Link>
                  {item.product.brand && (
                    <p className="text-xs text-muted-foreground mb-2">{item.product.brand}</p>
                  )}
                  <div className="text-sm text-muted-foreground mb-2">
                    Size: {item.variant.size} | Color: {item.variant.color}
                  </div>
                  <div className="font-semibold">
                    ${(item.product.discountPrice || item.product.price).toFixed(2)}
                  </div>
                </div>

                {/* Quantity & Actions */}
                <div className="flex flex-col justify-between items-end">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveItem(item.id)}
                    data-testid={`button-remove-${item.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1 || updateCartItem.isPending}
                      data-testid={`button-decrease-${item.id}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                      disabled={updateCartItem.isPending}
                      data-testid={`button-increase-${item.id}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  <div className="font-bold">
                    ${((item.product.discountPrice || item.product.price) * item.quantity).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-card border border-card-border p-6 sticky top-24">
              <h2 className="font-display text-2xl font-bold mb-6">Order Summary</h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${cart.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="font-medium">${cart.shipping.toFixed(2)}</span>
                </div>
                {cart.discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount</span>
                    <span className="font-medium">-${cart.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax (5%)</span>
                  <span className="font-medium">${cart.tax.toFixed(2)}</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>${cart.total.toFixed(2)}</span>
                </div>
              </div>

              {/* Coupon */}
              <div className="mb-6">
                {cart.couponCode ? (
                  <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3 flex justify-between items-center">
                    <span className="text-sm font-medium">Coupon: {cart.couponCode}</span>
                    <Button variant="ghost" size="sm" onClick={handleRemoveCoupon} data-testid="button-remove-coupon">
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      data-testid="input-coupon"
                    />
                    <Button
                      variant="outline"
                      onClick={handleApplyCoupon}
                      disabled={applyCoupon.isPending}
                      data-testid="button-apply-coupon"
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              <Button
                size="lg"
                className="w-full bg-primary text-primary-foreground hover:opacity-90"
                onClick={handleCheckout}
                data-testid="button-checkout"
              >
                Proceed to Checkout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
