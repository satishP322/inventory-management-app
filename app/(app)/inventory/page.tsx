'use client';

import { useEffect, useState } from 'react';
import { Plus, Minus, ArrowUpDown, Warehouse } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Product } from '@/types/inventory';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/authContext';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export default function Inventory() {
  const { user } = useAuth();
  const userId = user?.sub;

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [adjustmentType, setAdjustmentType] = useState<'IN' | 'OUT'>('IN');
  const [quantity, setQuantity] = useState('');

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
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) fetchProducts();
  }, [userId]);

  // ---------------- STOCK ADJUSTMENT ---------------- //
  const openAdjustDialog = (product: Product, type: 'IN' | 'OUT') => {
    setSelectedProduct(product);
    setAdjustmentType(type);
    setQuantity('');
    setIsAdjustDialogOpen(true);
  };

  const handleAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !userId) return;

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      toast({ title: 'Please enter a valid quantity', variant: 'destructive' });
      return;
    }

    try {
      // Call adjust-stock Lambda with query parameters
      const url = new URL(`${API_BASE}/adjust-stock`);
      url.searchParams.append('userId', userId);
      url.searchParams.append('productId', selectedProduct.productId);
      url.searchParams.append(
        'quantityChange',
        String(adjustmentType === 'IN' ? qty : -qty)
      );

      const res = await fetch(url.toString(), { method: 'POST' });
      const result = await res.json();

      if (result.data) {
        toast({
          title: 'Stock adjusted successfully',
          description: `${adjustmentType === 'IN' ? 'Added' : 'Removed'} ${qty} units`,
        });
        setIsAdjustDialogOpen(false);
        fetchProducts();
      } else if (result.error) {
        toast({ title: result.error, variant: 'destructive' });
      }
    } catch (error) {
      console.error('Error adjusting stock:', error);
      toast({ title: 'Error adjusting stock', variant: 'destructive' });
    }
  };

  // ---------------- STOCK STATUS ---------------- //
  const getStockStatus = (product: Product) => {
    if (!product.currentStock || !product.reorderThreshold) {
      return { label: 'Unknown', color: 'bg-gray-400 text-white' };
    }

    const ratio = product.currentStock / product.reorderThreshold;
    if (ratio <= 0.5)
      return { label: 'Critical', color: 'bg-red-600 text-white' }; 
    if (ratio < 1) 
      return { label: 'Low', color: 'bg-yellow-500 text-black' }; 
      return { label: 'Good', color: 'bg-green-500 text-white' }; 
  };

  // ---------------- RENDER ---------------- //
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Inventory</h1>
        <p className="text-muted-foreground">Monitor and adjust stock levels</p>
      </div>

      {!userId ? (
        <p className="text-muted-foreground">Please log in to view inventory.</p>
      ) : isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : products.length === 0 ? (
        <p className="text-muted-foreground">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => {
            const status = getStockStatus(product);
            const isLowStock =
              product.currentStock !== undefined &&
              product.reorderThreshold !== undefined &&
              product.currentStock < product.reorderThreshold;

            return (
              <div
                key={product.productId}
                className={cn(
                  'bg-card rounded-xl border p-5 transition-all hover:shadow-md',
                  isLowStock ? 'border-amber-500/50' : 'border-border'
                )}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-foreground">{product.name}</h3>
                    <p className="text-sm text-muted-foreground">{product.sku}</p>
                  </div>
                  <span
                    className={cn('px-2 py-1 rounded-full text-xs font-medium', status.color)}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">
                      {product.currentStock ?? '-'}
                    </p>
                    <p className="text-xs text-muted-foreground">Current Stock</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-muted-foreground">
                      {product.reorderThreshold ?? '-'}
                    </p>
                    <p className="text-xs text-muted-foreground">Reorder At</p>
                  </div>
                </div>

                {product.location && (
                  <p className="text-sm text-muted-foreground mb-4">
                    <Warehouse className="w-4 h-4 inline mr-1" />
                    {product.location}
                  </p>
                )}

                <div className="flex gap-2 p-1 bg-gray-50 rounded-lg shadow-sm">
                  <Button
                    variant="outline"
                    className="flex-1 hover:bg-green-50 transition-colors duration-200 shadow-md"
                    onClick={() => openAdjustDialog(product, 'IN')}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Stock
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 hover:bg-red-50 transition-colors duration-200 shadow-md"
                    onClick={() => openAdjustDialog(product, 'OUT')}
                    disabled={!product.currentStock || product.currentStock === 0}
                  >
                    <Minus className="w-4 h-4 mr-1" />
                    Remove Stock
                  </Button>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* STOCK ADJUST DIALOG */}
      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="bg-white rounded-xl p-6 shadow-lg max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowUpDown className="w-5 h-5" />
              {adjustmentType === 'IN' ? 'Add Stock' : 'Remove Stock'} - {selectedProduct?.name ?? '-'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAdjustment} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setIsAdjustDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                {adjustmentType === 'IN' ? 'Add Stock' : 'Remove Stock'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
