"use client";

import { LogOut, User, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/authContext";
import { useRouter } from "next/navigation";

export const TopBar = () => {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push("/auth");
  };

  const shopName = (typeof window !== "undefined" ? localStorage.getItem("shopName") : null) || "My Shop";
  const firstName = user?.given_name || "User";

  return (
    <header className="h-20 bg-[#F5E8D0] border-b border-border px-6 flex items-center justify-between relative">
      
      {/* LEFT: Shop Info */}
      <div>
        <h1 className="text-lg font-bold text-gray-800">
          {shopName}
        </h1>
        <p className="text-xs text-gray-600">
          Inventory Management System
        </p>
      </div>

      {/* RIGHT: User Menu */}
      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
             {/* Profile Icon */}
              <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center shadow-sm">
                <User className="w-6 h-6 text-white" />
              </div>


              {/* Name Text */}
             <div className="ml-1 text-left hidden sm:block">
                <p className="text-sm font-bold text-gray-900">
                  {firstName}
                </p>
              </div>


              <ChevronDown className="w-4 h-4 text-gray-600" />
            </Button>
          </DropdownMenuTrigger>

          {/* Dropdown Menu */}
          <DropdownMenuContent
            align="end"
            className="w-48 z-50 bg-white shadow-xl border rounded-md"
          >
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <User className="w-4 h-4 mr-2" />
              Profile
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
