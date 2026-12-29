"use client";

import Link from "next/link";
import { useState } from "react";
import { VehiclePicker } from "@/components/VehiclePicker";
import { useStore, userIdFromEmail, type User } from "@/lib/store";
import { clearUser, setGroup, setUser, track } from "@/lib/tracking";

const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function AccountPage() {
  const { user, ready, update, vehicle, orders } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [type, setType] = useState<User["accountType"]>("personal");
  const [workshop, setWorkshop] = useState("");

  function signIn(e: React.FormEvent) {
    e.preventDefault();
    const next: User = { id: userIdFromEmail(email), name: name.trim(), email: email.trim(), accountType: type, ...(type === "workshop" ? { workshopName: workshop.trim() } : {}) };
    update({ user: next });
    // Order matters: the user ID goes first so the events after it belong to this person.
    setUser(next.id, {
      account_type: next.accountType,
      ...(vehicle ? { vehicle_make: vehicle.make, vehicle_model: vehicle.model, vehicle_year: vehicle.year } : {}),
    });
    if (next.workshopName) setGroup("workshop", slug(next.workshopName), { workshop_name: next.workshopName, plan: "trade", discount_tier: "standard" });
    track("Signed In", { method: "email", account_type: next.accountType });
  }

  function signOut() {
    track("Signed Out");
    clearUser();
    update({ user: null, address: null });
  }

  if (!ready) return <div className="wrap section" />;

  if (user) {
    return (
      <div className="wrap section narrow">
        <h1 className="amp-mask">Hello, {user.name.split(" ")[0]}</h1>
        <dl className="totals">
          <div><dt>Account type</dt><dd>{user.accountType === "workshop" ? `Workshop, ${user.workshopName}` : "Personal"}</dd></div>
          <div><dt>Orders in this browser</dt><dd><Link href="/orders">{orders.length}</Link></dd></div>
          <div><dt>Amplitude user ID</dt><dd><code data-testid="user-id">{user.id}</code></dd></div>
        </dl>
        <h2>Your car</h2>
        <VehiclePicker source="account" />
        <p className="actions"><button type="button" className="btn btn-quiet" onClick={signOut}>Sign out</button></p>
      </div>
    );
  }

  return (
    <div className="wrap section narrow">
      <h1>Sign in</h1>
      <p className="lead">Use any name and a made-up email. There is no password, and the details stay in this browser.</p>
      <form className="form" id="sign-in" name="sign-in" onSubmit={signIn}>
        <label>Name<input autoComplete="off" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Email<input type="email" autoComplete="off" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <fieldset className="inline">
          <legend>Account type</legend>
          <label><input type="radio" name="type" checked={type === "personal"} onChange={() => setType("personal")} />Personal</label>
          <label><input type="radio" name="type" checked={type === "workshop"} onChange={() => setType("workshop")} />Workshop</label>
        </fieldset>
        {type === "workshop" && <label>Workshop name<input required value={workshop} onChange={(e) => setWorkshop(e.target.value)} /></label>}
        <button className="btn" type="submit">Sign in</button>
      </form>
    </div>
  );
}
