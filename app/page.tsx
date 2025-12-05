"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.push("/dashboard"); // redirect logged in users
    } else if (!isLoading && !user) {
      router.push("/auth"); // redirect to login/signup
    }
  }, [isLoading, user, router]);

  return <p>Loading...</p>; 
}
