import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useListProducts, useListCategories, ListProductsParams } from '@workspace/api-client-react';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductCardSkeleton } from '@/components/product/ProductCardSkeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const COLORS = ['Black', 'White', 'Blue', 'Gray', 'Green', 'Red', 'Brown'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export default function Products() {
  const [location] = useLocation();

  // Parse URL params on every render so they're always fresh
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const categoryFromUrl = urlParams.get('category') ? Number(urlParams.get('category')) : undefined;
  const searchFromUrl = urlParams.get('search') || undefined;
  const onSaleFromUrl = urlParams.get('onSale') === 'true' ? true : undefined;

  // Sidebar-driven overrides (empty = URL wins)
  const [selectedCategories, setSelectedCategories] = useState<number[]>(
    categoryFromUrl ? [categoryFromUrl] : []
  );
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [brandFilter, setBrandFilter] = useState('');
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [sort, setSort] = useState<ListProductsParams['sort']>('newest');
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState(searchFromUrl || '');

  // Reset sidebar whenever the nav URL changes (Men → Women → Accessories etc.)
  useEffect(() => {
    setSelectedCategories(categoryFromUrl ? [categoryFromUrl] : []);
    setSelectedColors([]);
    setSelectedSizes([]);
    setPriceRange([0, 1000]);
    setBrandFilter('');
    setSearchQuery(searchFromUrl || '');
    setPage(1);
  }, [location]); // eslint-disable-line react-hooks/exhaustive-deps

  // Single derived filters object — sidebar values take precedence over URL,
  // but URL category fills in when the sidebar hasn't overridden it yet.
  const filters: ListProductsParams = {
    search: searchQuery || undefined,
    onSale: onSaleFromUrl,
    category: selectedCategories.length > 0 ? selectedCategories[0] : categoryFromUrl,
    color: selectedColors[0] || undefined,
    size: selectedSizes[0] || undefined,
    brand: brandFilter || undefined,
    minPrice: priceRange[0],
    maxPrice: priceRange[1],
    sort,
    page,
    limit: 12,
  };

  const { data: productsData, isLoading } = useListProducts(filters);
  const { data: categories } = useListCategories();

  const toggleCategory = (categoryId: number) => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId) ? [] : [categoryId]
    );
  };

  const toggleColor = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [color]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [size]
    );
  };

  const totalPages = productsData ? Math.ceil(productsData.total / productsData.limit) : 0;

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 lg:px-8 py-8">
        <h1 className="font-display text-4xl font-bold mb-8">Shop All Products</h1>

        <div className="flex gap-8">
          {/* Sidebar Filters */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-6">
              {/* Categories */}
              <div>
                <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">Categories</h3>
                <div className="space-y-2">
                  {categories?.map((category) => (
                    <div key={category.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`cat-${category.id}`}
                        checked={selectedCategories.includes(category.id)}
                        onCheckedChange={() => toggleCategory(category.id)}
                        data-testid={`checkbox-category-${category.id}`}
                      />
                      <Label htmlFor={`cat-${category.id}`} className="text-sm cursor-pointer">
                        {category.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">Price Range</h3>
                <Slider
                  min={0}
                  max={1000}
                  step={10}
                  value={priceRange}
                  onValueChange={setPriceRange}
                  className="mb-2"
                  data-testid="slider-price"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>${priceRange[0]}</span>
                  <span>${priceRange[1]}</span>
                </div>
              </div>

              {/* Colors */}
              <div>
                <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">Color</h3>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => toggleColor(color)}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${
                        selectedColors.includes(color)
                          ? 'border-primary scale-110'
                          : 'border-border'
                      }`}
                      style={{
                        backgroundColor: color.toLowerCase(),
                      }}
                      title={color}
                      data-testid={`button-color-${color.toLowerCase()}`}
                    />
                  ))}
                </div>
              </div>

              {/* Sizes */}
              <div>
                <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">Size</h3>
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((size) => (
                    <Button
                      key={size}
                      variant={selectedSizes.includes(size) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleSize(size)}
                      data-testid={`button-size-${size.toLowerCase()}`}
                    >
                      {size}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Brand */}
              <div>
                <h3 className="font-semibold mb-3 text-sm uppercase tracking-wider">Brand</h3>
                <Input
                  placeholder="Search brand..."
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  data-testid="input-brand"
                />
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Search & Sort Bar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                className="flex-1"
                data-testid="input-search-products"
              />
              <Select
                value={sort}
                onValueChange={(value) => { setSort(value as ListProductsParams['sort']); setPage(1); }}
              >
                <SelectTrigger className="w-full sm:w-48" data-testid="select-sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="popular">Best Selling</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Count */}
            {productsData && (
              <p className="text-sm text-muted-foreground mb-4">
                Showing {productsData.products.length} of {productsData.total} products
              </p>
            )}

            {/* Products Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
              {isLoading
                ? [...Array(12)].map((_, i) => <ProductCardSkeleton key={i} />)
                : productsData?.products.map((product, i) => (
                    <ProductCard key={product.id} product={product} index={i} />
                  ))}
            </div>

            {/* Empty State */}
            {!isLoading && productsData?.products.length === 0 && (
              <div className="text-center py-16">
                <p className="text-lg text-muted-foreground mb-4">No products found</p>
                <Button onClick={() => setFilters({ page: 1, limit: 12, sort: 'newest' })}>
                  Clear Filters
                </Button>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setFilters({ ...filters, page: Math.max(1, (filters.page || 1) - 1) })}
                  disabled={filters.page === 1}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Page {filters.page || 1} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
                  disabled={filters.page === totalPages}
                  data-testid="button-next-page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
