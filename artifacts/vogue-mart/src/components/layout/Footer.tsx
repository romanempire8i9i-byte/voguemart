import { Link } from 'wouter';
import { Instagram, Facebook, Twitter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground mt-24">
      <div className="container mx-auto px-4 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          {/* Logo & Description */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-2xl font-bold mb-4">VogueMart</h3>
            <p className="text-sidebar-foreground/70 text-sm mb-6">
              Premium fashion destination for modern shoppers. Curated collections that blend luxury with accessibility.
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:text-primary">
                <Instagram className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:text-primary">
                <Facebook className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:text-primary">
                <Twitter className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Shop</h4>
            <ul className="space-y-2 text-sm text-sidebar-foreground/70">
              <li><Link href="/products?category=1" className="hover:text-primary transition-colors">Men</Link></li>
              <li><Link href="/products?category=2" className="hover:text-primary transition-colors">Women</Link></li>
              <li><Link href="/products?category=3" className="hover:text-primary transition-colors">Shoes</Link></li>
              <li><Link href="/products?category=4" className="hover:text-primary transition-colors">Jackets</Link></li>
              <li><Link href="/products?onSale=true" className="hover:text-primary transition-colors">Sale</Link></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Customer Service</h4>
            <ul className="space-y-2 text-sm text-sidebar-foreground/70">
              <li><Link href="/contact" className="hover:text-primary transition-colors">Contact Us</Link></li>
              <li><Link href="/orders" className="hover:text-primary transition-colors">Track Order</Link></li>
              <li><a href="#" className="hover:text-primary transition-colors">Shipping Info</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Returns</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Size Guide</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">Legal</h4>
            <ul className="space-y-2 text-sm text-sidebar-foreground/70">
              <li><a href="#" className="hover:text-primary transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-primary transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>

        {/* Newsletter */}
        <div className="border-t border-sidebar-border pt-8 mb-8">
          <div className="max-w-md">
            <h4 className="font-semibold mb-2">Stay Updated</h4>
            <p className="text-sm text-sidebar-foreground/70 mb-4">
              Subscribe to our newsletter for exclusive offers and new arrivals.
            </p>
            <form className="flex gap-2">
              <Input
                type="email"
                placeholder="Enter your email"
                className="bg-sidebar-accent border-sidebar-border text-sidebar-foreground"
                data-testid="input-newsletter"
              />
              <Button type="submit" className="bg-primary text-primary-foreground hover:opacity-90" data-testid="button-subscribe">
                Subscribe
              </Button>
            </form>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-sidebar-border pt-8 text-center text-sm text-sidebar-foreground/60">
          <p>&copy; {new Date().getFullYear()} VogueMart. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
