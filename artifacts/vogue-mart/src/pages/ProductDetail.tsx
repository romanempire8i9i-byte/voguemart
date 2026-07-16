import { useState } from 'react';
import { useParams, useLocation, Link } from 'wouter';
import {
  useGetProduct,
  useGetProductReviews,
  useGetRelatedProducts,
  useAddToCart,
  useAddToWishlist,
  useCreateReview,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ProductCard } from '@/components/product/ProductCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, Heart, Plus, Minus, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const productId = Number(params.id);

  const { data: product, isLoading } = useGetProduct(productId);
  const { data: reviews } = useGetProductReviews(productId);
  const { data: relatedProducts } = useGetRelatedProducts(productId);

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const addToCart = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const createReview = useCreateReview();

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to add items to your cart');
      setLocation('/login');
      return;
    }
    if (!selectedVariant) {
      toast.error('Please select a size and color');
      return;
    }

    addToCart.mutate(
      { data: { variantId: selectedVariant, quantity } },
      {
        onSuccess: () => {
          toast.success('Added to cart!');
        },
        onError: () => {
          toast.error('Failed to add to cart. Please try again.');
        },
      }
    );
  };

  const handleAddToWishlist = () => {
    if (!isAuthenticated) {
      toast.error('Please login to add to wishlist');
      setLocation('/login');
      return;
    }

    addToWishlist.mutate(
      { data: { productId } },
      {
        onSuccess: () => {
          toast.success('Added to wishlist');
        },
        onError: () => {
          toast.error('Failed to add to wishlist');
        },
      }
    );
  };

  const handleSubmitReview = () => {
    if (!isAuthenticated) {
      toast.error('Please login to leave a review');
      setLocation('/login');
      return;
    }

    createReview.mutate(
      { productId, data: { rating, review: reviewText } },
      {
        onSuccess: () => {
          toast.success('Review submitted');
          setReviewText('');
          setRating(5);
        },
        onError: () => {
          toast.error('Failed to submit review');
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <Skeleton className="h-8 w-64 mb-8" />
        <div className="grid lg:grid-cols-2 gap-12">
          <Skeleton className="aspect-square" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Product not found</h1>
        <Link href="/products">
          <Button>Continue Shopping</Button>
        </Link>
      </div>
    );
  }

  const images = product.images || [];
  const variants = product.variants || [];
  const selectedVariantData = variants.find((v) => v.id === selectedVariant);

  // Group variants by size and color for selection
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Set(variants.map((v) => v.color))];

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-4 w-4" />
          <Link href="/products" className="hover:text-foreground">Products</Link>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground">{product.name}</span>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Images */}
          <div>
            <div className="aspect-square bg-secondary mb-4 overflow-hidden">
              {images.length > 0 ? (
                <img
                  src={images[selectedImage]?.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No Image
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      'aspect-square bg-secondary overflow-hidden border-2 transition-colors',
                      selectedImage === i ? 'border-primary' : 'border-transparent'
                    )}
                    data-testid={`button-image-${i}`}
                  >
                    <img src={img.image} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {product.brand && (
              <div className="inline-block bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wider">
                {product.brand}
              </div>
            )}

            <h1 className="font-display text-4xl font-bold">{product.name}</h1>

            {/* Rating */}
            {product.averageRating && (
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'h-5 w-5',
                        i < Math.round(product.averageRating || 0)
                          ? 'fill-primary text-primary'
                          : 'text-muted'
                      )}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium">{product.averageRating.toFixed(1)}</span>
                <span className="text-sm text-muted-foreground">({product.reviewCount} reviews)</span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-center gap-3">
              {product.discountPrice ? (
                <>
                  <span className="text-3xl font-bold text-primary">
                    ${product.discountPrice.toFixed(2)}
                  </span>
                  <span className="text-xl text-muted-foreground line-through">
                    ${product.price.toFixed(2)}
                  </span>
                  <span className="bg-destructive text-destructive-foreground px-2 py-1 text-sm font-semibold">
                    -{Math.round(((product.price - product.discountPrice) / product.price) * 100)}%
                  </span>
                </>
              ) : (
                <span className="text-3xl font-bold">${product.price.toFixed(2)}</span>
              )}
            </div>

            {/* Color Selection */}
            {colors.length > 0 && (
              <div>
                <Label className="text-sm font-semibold mb-2 block">Color</Label>
                <div className="flex gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        const variant = variants.find((v) => v.color === color);
                        setSelectedVariant(variant?.id || null);
                      }}
                      className={cn(
                        'px-4 py-2 border-2 text-sm transition-all',
                        selectedVariantData?.color === color
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border hover:border-primary'
                      )}
                      data-testid={`button-select-color-${color}`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {sizes.length > 0 && (
              <div>
                <Label className="text-sm font-semibold mb-2 block">Size</Label>
                <div className="flex gap-2">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => {
                        const variant = variants.find((v) => v.size === size);
                        setSelectedVariant(variant?.id || null);
                      }}
                      className={cn(
                        'px-4 py-2 border-2 text-sm transition-all',
                        selectedVariantData?.size === size
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border hover:border-primary'
                      )}
                      data-testid={`button-select-size-${size}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Info */}
            {selectedVariantData && (
              <div className="text-sm">
                {selectedVariantData.stock > 0 ? (
                  <span className="text-green-600">In Stock ({selectedVariantData.stock} available)</span>
                ) : (
                  <span className="text-destructive">Out of Stock</span>
                )}
              </div>
            )}

            {/* Quantity */}
            <div>
              <Label className="text-sm font-semibold mb-2 block">Quantity</Label>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  data-testid="button-decrease-quantity"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={!selectedVariantData || quantity >= selectedVariantData.stock}
                  data-testid="button-increase-quantity"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                size="lg"
                className="flex-1 bg-primary text-primary-foreground hover:opacity-90"
                onClick={handleAddToCart}
                disabled={!selectedVariant || addToCart.isPending}
                data-testid="button-add-to-cart"
              >
                Add to Cart
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={handleAddToWishlist}
                disabled={addToWishlist.isPending}
                data-testid="button-add-to-wishlist"
              >
                <Heart className="h-5 w-5" />
              </Button>
            </div>

            {product.material && (
              <div className="pt-4 border-t">
                <p className="text-sm">
                  <span className="font-semibold">Material:</span> {product.material}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="description" className="mb-16">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="description">Description</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="reviews">Reviews ({reviews?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="description" className="py-8">
            <p className="text-muted-foreground leading-relaxed">{product.description || 'No description available.'}</p>
          </TabsContent>

          <TabsContent value="details" className="py-8">
            <dl className="space-y-2">
              {product.brand && (
                <div className="flex gap-4">
                  <dt className="font-semibold w-32">Brand:</dt>
                  <dd className="text-muted-foreground">{product.brand}</dd>
                </div>
              )}
              {product.material && (
                <div className="flex gap-4">
                  <dt className="font-semibold w-32">Material:</dt>
                  <dd className="text-muted-foreground">{product.material}</dd>
                </div>
              )}
              {product.categoryName && (
                <div className="flex gap-4">
                  <dt className="font-semibold w-32">Category:</dt>
                  <dd className="text-muted-foreground">{product.categoryName}</dd>
                </div>
              )}
            </dl>
          </TabsContent>

          <TabsContent value="reviews" className="py-8">
            <div className="space-y-8">
              {/* Rating Distribution */}
              {product.averageRating && (
                <div className="flex items-center gap-8 pb-8 border-b">
                  <div className="text-center">
                    <div className="text-5xl font-bold mb-2">{product.averageRating.toFixed(1)}</div>
                    <div className="flex justify-center mb-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            'h-4 w-4',
                            i < Math.round(product.averageRating || 0)
                              ? 'fill-primary text-primary'
                              : 'text-muted'
                          )}
                        />
                      ))}
                    </div>
                    <div className="text-sm text-muted-foreground">{product.reviewCount} reviews</div>
                  </div>
                </div>
              )}

              {/* Review Form */}
              {isAuthenticated && (
                <div className="bg-secondary p-6">
                  <h3 className="font-semibold mb-4">Write a Review</h3>
                  <div className="space-y-4">
                    <div>
                      <Label className="mb-2 block">Rating</Label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setRating(star)}
                            data-testid={`button-rating-${star}`}
                          >
                            <Star
                              className={cn(
                                'h-6 w-6 cursor-pointer transition-colors',
                                star <= rating ? 'fill-primary text-primary' : 'text-muted'
                              )}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="review">Your Review</Label>
                      <Textarea
                        id="review"
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Share your thoughts about this product..."
                        rows={4}
                        data-testid="textarea-review"
                      />
                    </div>
                    <Button onClick={handleSubmitReview} disabled={createReview.isPending} data-testid="button-submit-review">
                      Submit Review
                    </Button>
                  </div>
                </div>
              )}

              {/* Reviews List */}
              <div className="space-y-6">
                {reviews?.map((review) => (
                  <div key={review.id} className="border-b pb-6 last:border-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              'h-4 w-4',
                              i < review.rating ? 'fill-primary text-primary' : 'text-muted'
                            )}
                          />
                        ))}
                      </div>
                      <span className="font-medium">{review.userName || 'Anonymous'}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {review.review && <p className="text-muted-foreground">{review.review}</p>}
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Related Products */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div>
            <h2 className="font-display text-3xl font-bold mb-8">You May Also Like</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {relatedProducts.slice(0, 4).map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('text-sm font-medium', className)}>
      {children}
    </label>
  );
}
