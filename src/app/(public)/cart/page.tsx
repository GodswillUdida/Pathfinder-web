
"use client";

// cart/page.tsx
import { useCart } from "@/store/cart.store";

export default function CartPage() {
  const cart = useCart();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <h1 className="text-4xl font-bold">Cart Page</h1>
      <p className="mt-4 text-lg text-gray-600">
        This is the cart page. You can put your cart contents here.
      </p>
    </div>
  );
}