import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ChevronRight, Star } from 'lucide-react';
import { useListFeaturedProducts, useListCategories } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductCardSkeleton } from '@/components/product/ProductCardSkeleton';

export default function Home() {
  const { data: featured, isLoading: featuredLoading } = useListFeaturedProducts();
  const { data: categories, isLoading: categoriesLoading } = useListCategories();

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[70vh] min-h-[500px] flex items-center justify-center bg-secondary overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/50" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 text-center px-4 max-w-4xl mx-auto"
        >
          <h1 className="font-display text-5xl md:text-7xl font-bold mb-6 tracking-tight">
            Elevate Your Fashion
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Premium clothing at affordable prices
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/products">
              <Button size="lg" className="bg-primary text-primary-foreground hover:opacity-90" data-testid="button-shop-now">
                Shop Now
              </Button>
            </Link>
            <Link href="/products">
              <Button size="lg" variant="outline" data-testid="button-explore">
                Explore Collection
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Featured Categories */}
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="font-display text-3xl font-bold mb-8">Shop by Category</h2>
          {categoriesLoading ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex-shrink-0 w-48 h-64 bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {categories?.slice(0, 6).map((category) => (
                <Link key={category.id} href={`/products?category=${category.id}`}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="flex-shrink-0 w-48 h-64 relative overflow-hidden bg-secondary cursor-pointer group"
                    data-testid={`card-category-${category.id}`}
                  >
                    {category.image && (
                      <img
                        src={category.image}
                        alt={category.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent flex items-end p-4">
                      <div>
                        <h3 className="font-semibold text-lg text-background">{category.name}</h3>
                        {category.productCount !== undefined && (
                          <p className="text-sm text-background/80">{category.productCount} items</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </motion.div>
      </section>

      {/* Trending Products */}
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-8">
          <h2 className="font-display text-3xl font-bold">Trending Now</h2>
          <Link href="/products?sort=popular">
            <Button variant="ghost" className="gap-2">
              View All <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {featuredLoading
            ? [...Array(8)].map((_, i) => <ProductCardSkeleton key={i} />)
            : featured?.trending.slice(0, 8).map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
        </div>
      </section>

      {/* Flash Sale */}
      {featured?.flashSale && featured.flashSale.length > 0 && (
        <section className="bg-destructive text-destructive-foreground py-16">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="text-center mb-8">
              <span className="inline-block bg-background text-foreground px-4 py-2 text-sm font-bold mb-4">
                FLASH SALE
              </span>
              <h2 className="font-display text-4xl font-bold">Limited Time Offers</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featured.flashSale.slice(0, 4).map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-8">
          <h2 className="font-display text-3xl font-bold">Best Sellers</h2>
          <Link href="/products?sort=popular">
            <Button variant="ghost" className="gap-2">
              View All <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {featuredLoading
            ? [...Array(4)].map((_, i) => <ProductCardSkeleton key={i} />)
            : featured?.bestSellers.slice(0, 4).map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-secondary py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-center mb-12">What Our Customers Say</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah Johnson',
                text: 'Incredible quality and fast shipping. The attention to detail in every piece is remarkable.',
                rating: 5,
              },
              {
                name: 'Michael Chen',
                text: 'Best fashion discovery this year. The curated collections are always on point.',
                rating: 5,
              },
              {
                name: 'Emma Williams',
                text: 'Premium quality without the premium price tag. VogueMart has become my go-to for wardrobe essentials.',
                rating: 5,
              },
            ].map((testimonial, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="bg-card p-6 border border-card-border"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>
                <p className="text-sm mb-4 italic">&quot;{testimonial.text}&quot;</p>
                <p className="font-semibold text-sm">{testimonial.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div className="bg-primary text-primary-foreground p-12 text-center">
          <h2 className="font-display text-3xl font-bold mb-4">Join Our Newsletter</h2>
          <p className="mb-6 max-w-md mx-auto">
            Get exclusive access to new collections, special offers, and style inspiration.
          </p>
          <form className="flex gap-2 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 px-4 py-2 bg-background text-foreground border-0 focus:outline-none focus:ring-2 focus:ring-primary-foreground"
            />
            <Button
              type="submit"
              variant="secondary"
              className="bg-foreground text-background hover:opacity-90"
            >
              Subscribe
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
