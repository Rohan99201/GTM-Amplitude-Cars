"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckoutShell } from "@/components/CheckoutShell";
import { EMIRATES } from "@/lib/config";
import { cartProps } from "@/lib/orders";
import { useStore, type Address } from "@/lib/store";
import { track } from "@/lib/tracking";

const BLANK: Address = { name: "", email: "", phone: "", street: "", city: "", emirate: "" };

export default function CheckoutPage() {
  const router = useRouter();
  const { ready, address, user, update, lines, totals, promo } = useStore();
  const [form, setForm] = useState<Address>(BLANK);

  useEffect(() => {
    if (ready) setForm(address ?? { ...BLANK, name: user?.name ?? "", email: user?.email ?? "" });
    // Fill the form once, when saved details have loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const field = (key: keyof Address) => ({ value: form[key], required: true, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value }) });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    update({ address: form });
    // Only the emirate is sent. Name, email, phone and street stay out of analytics.
    track("Checkout Details Submitted", { ...cartProps(lines, totals, promo), emirate: form.emirate, is_guest: !user });
    router.push("/checkout/shipping");
  }

  return (
    <CheckoutShell step={1}>
      <form className="form" id="checkout-details" name="checkout-details" onSubmit={submit}>
        <h2>Your details</h2>
        <label>Full name<input autoComplete="name" {...field("name")} /></label>
        <label>Email<input type="email" autoComplete="email" {...field("email")} /></label>
        <label>Phone<input type="tel" autoComplete="tel" {...field("phone")} /></label>
        <label>Street and building<input autoComplete="street-address" {...field("street")} /></label>
        <div className="pair">
          <label>City or area<input autoComplete="address-level2" {...field("city")} /></label>
          <label>Emirate<select {...field("emirate")}><option value="">Choose one</option>{EMIRATES.map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        <button className="btn" type="submit">Continue to delivery</button>
      </form>
    </CheckoutShell>
  );
}
