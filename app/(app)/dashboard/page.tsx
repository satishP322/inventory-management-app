'use client';

import { useEffect, useState } from 'react';
import { Package, Boxes, AlertTriangle, DollarSign } from 'lucide-react';
import { StatCard } from '@/components/dashboard/StatCard';
import { LowStockTable } from '@/components/dashboard/LowStockTable';
import { RecentSalesCard } from '@/components/dashboard/RecentSalesCard';
import { Product, Sale, DashboardStats } from '@/types/inventory';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/authContext';


const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://fcev8bmdl0.execute-api.ap-south-1.amazonaws.com/dev';

export default function Dashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalStockUnits: 0,
    lowStockCount: 0,
    todaySalesValue: 0,
    recentSalesValue: 0,
  });

  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const userId = user?.sub;

  
  const normalizeArray = <T,>(raw: any, possibleKeys: string[] = []): T[] => {
    if (!raw) return [];
    
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return normalizeArray<T>(parsed, possibleKeys);
      } catch {
        return [];
      }
    }
    
    if (raw.body) {
      try {
        const inner = typeof raw.body === 'string' ? JSON.parse(raw.body) : raw.body;
        return normalizeArray<T>(inner, possibleKeys);
      } catch {
        return [];
      }
    }

    if (Array.isArray(raw)) return raw as T[];

    for (const key of ['items', 'products', 'data', ...possibleKeys]) {
      if (raw[key] && Array.isArray(raw[key])) return raw[key] as T[];
    }


    const arrayVal = Object.values(raw).find((v) => Array.isArray(v));
    if (arrayVal) return arrayVal as T[];

    return [];
  };

  useEffect(() => {
    if (authLoading || !isAuthenticated || !userId) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        console.log('==== FRONTEND DEBUG LOGS ====');
        console.log('API_BASE =', API_BASE);
        console.log('User ID =', userId);

        // ---- Products ----
        console.log(`[CALL] GET Products → ${API_BASE}/getProducts?userId=${userId}`);
        const productsRes = await fetch(`${API_BASE}/getProducts?userId=${userId}`, { method: 'GET' });
        if (!productsRes.ok) {
          console.warn('Products fetch failed:', productsRes.status, await safeText(productsRes));
          throw new Error('Failed to fetch products');
        }
        const productsJson = await parseJsonSafe(productsRes);
        const products: Product[] = normalizeArray<Product>(productsJson, ['products']);

        // ---- Sales ----
        console.log(`[CALL] GET Sales → ${API_BASE}/getSales?userId=${userId}`);
        const salesRes = await fetch(`${API_BASE}/getSales?userId=${userId}`, { method: 'GET' });
        if (!salesRes.ok) {
          console.warn('Sales fetch failed:', salesRes.status, await safeText(salesRes));
          throw new Error('Failed to fetch sales');
        }
        const salesJson = await parseJsonSafe(salesRes);
        const sales: Sale[] = normalizeArray<Sale>(salesJson, ['items']);

        // ---- Today Stats ----
        console.log(`[CALL] GET Sales Stats → ${API_BASE}/getsales_stats?userId=${userId}&period=today`);
        const statsRes = await fetch(`${API_BASE}/getsales_stats?userId=${userId}&period=today`, { method: 'GET' });
        if (!statsRes.ok) {
          console.warn('Stats fetch failed:', statsRes.status, await safeText(statsRes));
        }
        const statsJson = statsRes.ok ? await parseJsonSafe(statsRes) : null;

        let todayStats = { totalRevenue: 0 };
        if (statsJson) {
          if (statsJson.body) {
            try {
              const parsed = typeof statsJson.body === 'string' ? JSON.parse(statsJson.body) : statsJson.body;
              todayStats = parsed.data ?? parsed;
            } catch {
              todayStats = statsJson.data ?? todayStats;
            }
          } else {
            todayStats = statsJson.data ?? statsJson ?? todayStats;
          }
        }

        // ---- Filter Low Stock ----
        const lowStock = products.filter(p => (p.currentStock ?? 0) < (p.reorderThreshold ?? 0));

        // ---- Set State ----
        setLowStockProducts(lowStock);
        setRecentSales(sales);
        setStats({
          totalProducts: products.length,
          totalStockUnits: products.reduce((sum, p) => sum + (Number(p.currentStock) || 0), 0),
          lowStockCount: lowStock.length,
          todaySalesValue: Number(todayStats.totalRevenue ?? todayStats.totalRevenue ?? 0) || 0,
          recentSalesValue: sales.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0),
        });

      } catch (error) {
        toast({
          title: 'Failed to load dashboard data',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };

    // small helpers used inside fetchData
    async function parseJsonSafe(res: Response) {
      try {
        return await res.json();
      } catch {
        const text = await res.text().catch(() => '');
        try {
          return text ? JSON.parse(text) : null;
        } catch {
          return null;
        }
      }
    }
    async function safeText(res: Response) {
      try {
        return await res.text();
      } catch {
        return '<no body>';
      }
    }

    fetchData();
  }, [authLoading, isAuthenticated, userId]);

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your inventory and sales</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Products" value={stats.totalProducts} icon={Package} />
        <StatCard title="Stock Units" value={stats.totalStockUnits.toLocaleString()} icon={Boxes} />
        <StatCard
          title="Low Stock Items"
          value={stats.lowStockCount}
          icon={AlertTriangle}
          variant={stats.lowStockCount > 0 ? 'warning' : 'default'}
        />
        <StatCard
          title="Today's Sales"
          value={`$${stats.todaySalesValue.toFixed(2)}`}
          icon={DollarSign}
          variant="success"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LowStockTable products={lowStockProducts} />
        <RecentSalesCard sales={recentSales} />
      </div>
    </div>
  );
}
