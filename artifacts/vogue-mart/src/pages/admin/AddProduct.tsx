import { useState } from 'react';
import { useLocation } from 'wouter';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListCategories, useCreateProduct } from '@workspace/api-client-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  brand: z.string().optional(),
  categoryId: z.number({ required_error: 'Category is required' }),
  price: z.number().min(0, 'Price must be positive'),
  discountPrice: z.number().optional(),
  material: z.string().optional(),
  description: z.string().optional(),
  images: z.array(z.object({ url: z.string().url('Invalid URL') })),
  variants: z.array(z.object({
    size: z.string().min(1, 'Size is required'),
    color: z.string().min(1, 'Color is required'),
    stock: z.number().min(0, 'Stock must be non-negative'),
  })),
});

type ProductForm = z.infer<typeof productSchema>;

export default function AddProduct() {
  const [, setLocation] = useLocation();
  const { data: categories } = useListCategories();
  const createProduct = useCreateProduct();

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      brand: '',
      price: 0,
      discountPrice: undefined,
      material: '',
      description: '',
      images: [{ url: '' }],
      variants: [{ size: 'M', color: 'Black', stock: 0 }],
    },
  });

  const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
    control: form.control,
    name: 'images',
  });

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({
    control: form.control,
    name: 'variants',
  });

  const onSubmit = (data: ProductForm) => {
    const payload = {
      ...data,
      images: data.images.map(img => img.url).filter(url => url),
      discountPrice: data.discountPrice || undefined,
    };

    createProduct.mutate(
      { data: payload },
      {
        onSuccess: () => {
          toast.success('Product created successfully');
          setLocation('/admin/products');
        },
        onError: () => {
          toast.error('Failed to create product');
        },
      }
    );
  };

  return (
    <AdminLayout>
      <h1 className="font-display text-4xl font-bold mb-8">Add New Product</h1>

      <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-3xl">
        <div className="bg-card border border-card-border p-6 space-y-6">
          {/* Basic Info */}
          <div>
            <Label htmlFor="name">Product Name</Label>
            <Input id="name" {...form.register('name')} data-testid="input-product-name" />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="brand">Brand</Label>
              <Input id="brand" {...form.register('brand')} data-testid="input-product-brand" />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                onValueChange={(value) => form.setValue('categoryId', Number(value))}
              >
                <SelectTrigger data-testid="select-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((cat) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.formState.errors.categoryId && (
                <p className="text-sm text-destructive mt-1">{form.formState.errors.categoryId.message}</p>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="price">Price ($)</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                {...form.register('price', { valueAsNumber: true })}
                data-testid="input-product-price"
              />
              {form.formState.errors.price && (
                <p className="text-sm text-destructive mt-1">{form.formState.errors.price.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="discountPrice">Discount Price ($)</Label>
              <Input
                id="discountPrice"
                type="number"
                step="0.01"
                {...form.register('discountPrice', { valueAsNumber: true })}
                data-testid="input-product-discount"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="material">Material</Label>
            <Input id="material" {...form.register('material')} data-testid="input-product-material" />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={4}
              {...form.register('description')}
              data-testid="textarea-product-description"
            />
          </div>

          {/* Images */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Product Images</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => appendImage({ url: '' })}
                data-testid="button-add-image"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Image
              </Button>
            </div>
            <div className="space-y-2">
              {imageFields.map((field, index) => (
                <div key={field.id} className="flex gap-2">
                  <Input
                    {...form.register(`images.${index}.url`)}
                    placeholder="Image URL"
                    data-testid={`input-image-${index}`}
                  />
                  {imageFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeImage(index)}
                      data-testid={`button-remove-image-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Variants */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <Label>Variants</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => appendVariant({ size: 'M', color: 'Black', stock: 0 })}
                data-testid="button-add-variant"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Variant
              </Button>
            </div>
            <div className="space-y-2">
              {variantFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-4 gap-2">
                  <Input
                    {...form.register(`variants.${index}.size`)}
                    placeholder="Size"
                    data-testid={`input-variant-size-${index}`}
                  />
                  <Input
                    {...form.register(`variants.${index}.color`)}
                    placeholder="Color"
                    data-testid={`input-variant-color-${index}`}
                  />
                  <Input
                    {...form.register(`variants.${index}.stock`, { valueAsNumber: true })}
                    type="number"
                    placeholder="Stock"
                    data-testid={`input-variant-stock-${index}`}
                  />
                  {variantFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeVariant(index)}
                      data-testid={`button-remove-variant-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <Button
              type="submit"
              className="bg-primary text-primary-foreground"
              disabled={createProduct.isPending}
              data-testid="button-submit-product"
            >
              {createProduct.isPending ? 'Creating...' : 'Create Product'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation('/admin/products')}
            >
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
