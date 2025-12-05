"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  Receipt,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const navItems = [
  { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { title: "Products", path: "/products", icon: Package },
  { title: "Inventory", path: "/inventory", icon: Warehouse },
  { title: "Sales", path: "/sales", icon: Receipt },
  { title: "Settings", path: "/settings", icon: Settings },
];

export const AppSidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "h-screen bg-[#0d0f14] border-r border-[#1a1d24] flex flex-col transition-all duration-300 shadow-lg",
        collapsed ? "w-20" : "w-72"
      )}
    >
      <div className="p-4 border-b border-[#1a1d24] flex items-center justify-between">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center">
              <Warehouse className="w-6 h-6 text-primary" />
            </div>
            <span className="font-bold text-white text-lg tracking-wide">StockFlow</span>
          </motion.div>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-300 hover:bg-[#1a1d24] rounded-xl"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </Button>
      </div>

      <nav className="flex-1 p-3 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link key={item.path} href={item.path}>
              <motion.div
                whileHover={{ scale: 1.04 }}
                className={cn(
                  "flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer transition-all",
                  isActive
                    ? "bg-white text-black font-semibold shadow-md"
                    : "text-gray-300 hover:bg-[#1a1d24] hover:text-white"
                )}
              >
                <item.icon className="w-5 h-5" />
                {!collapsed && <span className="text-sm font-medium">{item.title}</span>}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-[#1a1d24] text-gray-500 text-xs">
        </div>
      )}
    </aside>
  );
};
