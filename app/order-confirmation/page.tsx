import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "./Confirmation";

export const metadata: Metadata = { title: "Order confirmed" };

export default function OrderConfirmationPage() {
  return <Suspense fallback={<div className="wrap section" />}><Confirmation /></Suspense>;
}
