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
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  
  const [filters, setFilters] = useState<ListProductsParams>({
    search: searchParams.get('search') || undefined,
    category: searchParams.get('category') ? Number(searchParams.get('category')) : undefined,
    sort: (searchParams.get('sort') as ListProductsParams['sort']) || 'newest',
    page: 1,
    limit: 12,
    minPrice: 0,
    maxPrice: 1000,
  });

  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>(
    filters.category ? [filters.category] : []
  );
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [brandFilter, setBrandFilter] = useState('');

  const { data: productsData, isLoading } = useListProducts(filters);
  const { data: categories } = useListCategories();

  useEffect(() => {
    const updatedFilters: ListProductsParams = {
      ...filters,
      category: selectedCategories[0] || undefined,
      color: selectedColors[0] || undefined,
      size: selectedSizes[0] || undefined,
      brand: brandFilter || undefined,
      minPrice: priceRange[0],
      maxPrice: priceRange[1],
    };
    setFilters(updatedFilters);
  }, [selectedCategories, selectedColors, selectedSizes, brandFilter, priceRange]);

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
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })}
                className="flex-1"
                data-testid="input-search-products"
              />
              <Select
                value={filters.sort || 'newest'}
                onValueChange={(value) => setFilters({ ...filters, sort: value as ListProductsParams['sort'], page: 1 })}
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
