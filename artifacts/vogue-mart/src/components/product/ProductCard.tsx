import { Link } from 'wouter';
import { Star, ShoppingBag } from 'lucide-react';
import { motion } from 'framer-motion';
import { ProductSummary } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { useAddToCart } from '@workspace/api-client-react';
import { toast } from 'sonner';

interface ProductCardProps {
  product: ProductSummary;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const addToCart = useAddToCart();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Find first available variant
    // Note: ProductSummary doesn't have variants, so we'll need to navigate to detail page
    toast.info('Please select size and color on product page');
  };

  const discountPercentage = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
    >
      <Link href={`/products/${product.id}`}>
        <div className="group relative bg-card border border-card-border overflow-hidden cursor-pointer" data-testid={`card-product-${product.id}`}>
          {/* Image */}
          <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
            {product.primaryImage ? (
              <img
                src={product.primaryImage}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                No Image
              </div>
            )}

            {/* Discount Badge */}
            {discountPercentage > 0 && (
              <div className="absolute top-3 right-3 bg-destructive text-destructive-foreground px-2 py-1 text-xs font-semibold">
                -{discountPercentage}%
              </div>
            )}

            {/* Quick Add Button */}
            <div className="absolute bottom-0 left-0 right-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
              <Button
                className="w-full rounded-none bg-primary text-primary-foreground hover:opacity-90"
                onClick={handleQuickAdd}
                data-testid={`button-quick-add-${product.id}`}
              >
                <ShoppingBag className="h-4 w-4 mr-2" />
                Quick Add
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 space-y-2">
            {/* Brand */}
            {product.brand && (
              <p className="text-xs text-muted-foreground uppercase tracking-wider">{product.brand}</p>
            )}

            {/* Product Name */}
            <h3 className="font-medium text-sm line-clamp-2 group-hover:text-primary transition-colors">
              {product.name}
            </h3>

            {/* Rating */}
            {product.averageRating && product.reviewCount ? (
              <div className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-primary text-primary" />
                <span className="text-xs font-medium">{product.averageRating.toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
              </div>
            ) : null}

            {/* Price */}
            <div className="flex items-center gap-2">
              {product.discountPrice ? (
                <>
                  <span className="text-base font-semibold text-primary">
                    ${product.discountPrice.toFixed(2)}
                  </span>
                  <span className="text-sm text-muted-foreground line-through">
                    ${product.price.toFixed(2)}
                  </span>
                </>
              ) : (
                <span className="text-base font-semibold">${product.price.toFixed(2)}</span>
              )}
            </div>

            {/* Stock Indicator */}
            {product.totalStock !== undefined && product.totalStock < 10 && product.totalStock > 0 && (
              <p className="text-xs text-destructive">Only {product.totalStock} left!</p>
            )}
            {product.totalStock === 0 && (
              <p className="text-xs text-muted-foreground">Out of stock</p>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
