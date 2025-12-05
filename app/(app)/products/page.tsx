'use client';

import { useEffect, useState, useMemo } from 'react';
import { Plus, Search, Filter, Edit, Trash2, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from '@/hooks/use-toast';
import { Product, ProductFilters } from '@/types/inventory';
import { useAuth } from '@/contexts/authContext';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Products() {
  const { user } = useAuth();
  const userId = user?.sub;

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<ProductFilters>({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    unitPrice: '',
    currentStock: '',
    reorderThreshold: '',
    location: '',
    description: '',
  });
  const [customCategory, setCustomCategory] = useState(''); 

  // ---------------- FETCH PRODUCTS ---------------- //
  const fetchProducts = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/getProducts?userId=${userId}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast({ title: 'Error fetching products', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [userId]);

  // ---------------- DYNAMIC CATEGORIES ---------------- //
  const productCategories = useMemo(
    () => Array.from(new Set(products.map(p => p.category))).sort(),
    [products]
  );

  // ---------------- FRONTEND FILTERING ---------------- //
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = filters.search
        ? p.name.toLowerCase().includes(filters.search.toLowerCase()) ||
          p.sku.toLowerCase().includes(filters.search.toLowerCase())
        : true;
      const matchesCategory = filters.category ? p.category === filters.category : true;
      return matchesSearch && matchesCategory;
    });
  }, [products, filters]);

  // ---------------- FORM HANDLERS ---------------- //
  const resetForm = () => {
    setFormData({
      name: '',
      sku: '',
      category: '',
      unitPrice: '',
      currentStock: '',
      reorderThreshold: '',
      location: '',
      description: '',
    });
    setCustomCategory('');
    setEditingProduct(null);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      category: product.category,
      unitPrice: product.unitPrice.toString(),
      currentStock: product.currentStock.toString(),
      reorderThreshold: product.reorderThreshold.toString(),
      location: product.location || '',
      description: product.description || '',
    });
    setCustomCategory('');
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    const finalCategory = customCategory.trim() || formData.category;

    if (!finalCategory) {
      toast({ title: 'Please select or enter a category', variant: 'destructive' });
      return;
    }

    const payload = {
      userId,
      name: formData.name,
      sku: formData.sku,
      category: finalCategory,
      unitPrice: parseFloat(formData.unitPrice),
      currentStock: parseInt(formData.currentStock),
      reorderThreshold: parseInt(formData.reorderThreshold),
      location: formData.location || undefined,
      description: formData.description || undefined,
    };

    try {
      let url: string;

      if (editingProduct) {
        const fullPayload = { ...payload, productId: editingProduct.productId };
        url = `${API_BASE}/updateProduct?data=${encodeURIComponent(JSON.stringify(fullPayload))}`;
        await fetch(url, { method: "PUT" });
      } else {
        url = `${API_BASE}/addProduct?data=${encodeURIComponent(JSON.stringify(payload))}`;
        await fetch(url, { method: "POST" });
      }

      toast({
        title: editingProduct ? "Product updated successfully" : "Product created successfully",
      });
      setIsDialogOpen(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      toast({ title: "Error saving product", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!userId) return;
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const res = await fetch(`${API_BASE}/deleteProduct?userId=${userId}&productId=${id}`, {
        method: 'DELETE',
      });

      const data = await res.json();

      if (res.ok) {
        toast({ title: 'Product deleted' });
        fetchProducts();
      } else {
        toast({ title: data.error || 'Error deleting product', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error deleting product', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Dialog */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Products</h1>
          <p className="text-muted-foreground">Manage your product catalog</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg bg-white">
            <DialogHeader>
              <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name & SKU */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name</Label>
                  <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input id="sku" value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} required />
                </div>
              </div>

              {/* Category & Price */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger className="bg-white rounded-lg shadow-md border border-border">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent className="bg-white rounded-xl shadow-lg border border-border p-2 z-50">
                      {productCategories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {/* Custom Category Input */}
                  <Input
                    placeholder="Or enter new category"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unitPrice">Unit Price ($)</Label>
                  <Input id="unitPrice" type="number" step="0.01" value={formData.unitPrice} onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })} required />
                </div>
              </div>

              {/* Stock & Threshold */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentStock">Current Stock</Label>
                  <Input id="currentStock" type="number" value={formData.currentStock} onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reorderThreshold">Reorder Threshold</Label>
                  <Input id="reorderThreshold" type="number" value={formData.reorderThreshold} onChange={(e) => setFormData({ ...formData, reorderThreshold: e.target.value })} required />
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location">Location (Optional)</Label>
                <Input id="location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="e.g., Shelf A1" />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Input id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Enter product description" />
              </div>

              <Button type="submit" className="w-full">{editingProduct ? 'Update Product' : 'Create Product'}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            className="pl-10"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <Select
          value={filters.category || 'all'}
          onValueChange={(value) => setFilters({ ...filters, category: value === 'all' ? undefined : value })}
        >
          <SelectTrigger className="w-full sm:w-40 bg-white rounded-lg shadow-md border border-border flex items-center gap-2">
            <Filter className="w-4 h-4" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent className="bg-white rounded-xl shadow-lg border border-border p-2 z-50">
            <SelectItem value="all">All Categories</SelectItem>
            {productCategories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Products Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-card rounded-xl border border-border">
          <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No products found</p>
        </div>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr className="text-left text-sm text-muted-foreground">
                  <th className="px-4 py-3 font-bold">Product</th>
                  <th className="px-4 py-3 font-bold">SKU</th>
                  <th className="px-4 py-3 font-bold">Category</th>
                  <th className="px-4 py-3 font-bold text-right">Price</th>
                  <th className="px-4 py-3 font-bold text-right">Stock</th>
                  <th className="px-4 py-3 font-bold text-right">Threshold</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((product) => {
                  const isLowStock = product.currentStock < product.reorderThreshold;
                  return (
                    <tr key={product.productId} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{product.name}</p>
                        {product.location && <p className="text-xs text-muted-foreground">{product.location}</p>}
                      </td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{product.sku}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">{product.category}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">${product.unitPrice.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={isLowStock ? 'text-destructive font-semibold' : 'text-foreground'}>{product.currentStock}</span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{product.reorderThreshold}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}><Edit className="w-4 h-4 text-blue-600 hover:text-blue-800" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(product.productId)}><Trash2 className="w-4 h-4 text-red-600 hover:text-red-800" /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
