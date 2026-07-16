import { useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { useGetWishlist, useRemoveFromWishlist, useAddToCart } from '@workspace/api-client-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { X, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';

export default function Wishlist() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { data: wishlist, isLoading } = useGetWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation('/login');
    }
  }, [isAuthenticated, setLocation]);

  const handleRemove = (itemId: number) => {
    removeFromWishlist.mutate(
      { itemId },
      {
        onSuccess: () => {
          toast.success('Removed from wishlist');
        },
        onError: () => {
          toast.error('Failed to remove from wishlist');
        },
      }
    );
  };

  const handleMoveToCart = (productId: number) => {
    // Note: AddToCart requires variantId, so we'll redirect to product page
    toast.info('Please select size and color on product page');
    setLocation(`/products/${productId}`);
  };

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4]" />
          ))}
        </div>
      </div>
    );
  }

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="font-display text-3xl font-bold mb-4">Your Wishlist is Empty</h1>
        <p className="text-muted-foreground mb-8">Save your favorite items for later</p>
        <Link href="/products">
          <Button size="lg" className="bg-primary text-primary-foreground">
            Browse Products
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <h1 className="font-display text-4xl font-bold mb-8">My Wishlist</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {wishlist.map((item) => (
            <div key={item.id} className="group relative bg-card border border-card-border overflow-hidden" data-testid={`wishlist-item-${item.id}`}>
              {/* Remove Button */}
              <button
                onClick={() => handleRemove(item.id)}
                className="absolute top-2 right-2 z-10 w-8 h-8 bg-background/80 hover:bg-background rounded-full flex items-center justify-center transition-colors"
                data-testid={`button-remove-wishlist-${item.id}`}
              >
                <X className="h-4 w-4" />
              </button>

              <Link href={`/products/${item.product.id}`}>
                {/* Image */}
                <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
                  {item.product.primaryImage ? (
                    <img
                      src={item.product.primaryImage}
                      alt={item.product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      No Image
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 space-y-2">
                  {item.product.brand && (
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">{item.product.brand}</p>
                  )}

                  <h3 className="font-medium text-sm line-clamp-2">{item.product.name}</h3>

                  <div className="flex items-center gap-2">
                    {item.product.discountPrice ? (
                      <>
                        <span className="text-base font-semibold text-primary">
                          ${item.product.discountPrice.toFixed(2)}
                        </span>
                        <span className="text-sm text-muted-foreground line-through">
                          ${item.product.price.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="text-base font-semibold">${item.product.price.toFixed(2)}</span>
                    )}
                  </div>
                </div>
              </Link>

              {/* Move to Cart Button */}
              <div className="p-4 pt-0">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleMoveToCart(item.product.id)}
                  data-testid={`button-move-to-cart-${item.id}`}
                >
                  <ShoppingBag className="h-4 w-4 mr-2" />
                  Move to Cart
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
