"use client";

import { useState } from "react";
import { VEHICLES } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { pushCommand, track, updateUser } from "@/lib/tracking";

const MAKES = [...new Set(VEHICLES.map((v) => v.make))];

export function VehiclePicker({ source, onDone }: { source: string; onDone?: () => void }) {
  const { vehicle, update, ready } = useStore();
  const [make, setMake] = useState("");
  const [modelId, setModelId] = useState("");
  const [year, setYear] = useState("");
  const models = VEHICLES.filter((v) => v.make === make);
  const model = VEHICLES.find((v) => v.id === modelId);
  const years = model ? Array.from({ length: model.to - model.from + 1 }, (_, i) => model.to - i) : [];

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!model || !year) return;
    const next = { id: model.id, make: model.make, model: model.model, year: Number(year) };
    update({ vehicle: next });
    updateUser({ vehicle_make: next.make, vehicle_model: next.model, vehicle_year: next.year });
    track("Vehicle Selected", { vehicle_make: next.make, vehicle_model: next.model, vehicle_year: next.year, source });
    onDone?.();
  }

  function remove() {
    if (!vehicle) return;
    track("Vehicle Removed", { vehicle_make: vehicle.make, vehicle_model: vehicle.model, vehicle_year: vehicle.year, source });
    pushCommand("vehicleRemoved");
    update({ vehicle: null });
    setMake("");
    setModelId("");
    setYear("");
  }

  if (ready && vehicle) {
    return (
      <div className="plate-wrap">
        <p>Showing parts that fit your car</p>
        <div className="plate"><b>{vehicle.year}</b><span>{vehicle.make} {vehicle.model}</span></div>
        <button type="button" className="link" onClick={remove}>Change car</button>
      </div>
    );
  }

  return (
    <form className="picker" onSubmit={save} aria-label="Choose your car">
      <label>Make
        <select value={make} required onChange={(e) => { setMake(e.target.value); setModelId(""); setYear(""); }}>
          <option value="">Choose a make</option>
          {MAKES.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <label>Model
        <select value={modelId} required disabled={!make} onChange={(e) => { setModelId(e.target.value); setYear(""); }}>
          <option value="">Choose a model</option>
          {models.map((m) => <option key={m.id} value={m.id}>{m.model}</option>)}
        </select>
      </label>
      <label>Year
        <select value={year} required disabled={!model} onChange={(e) => setYear(e.target.value)}>
          <option value="">Choose a year</option>
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </label>
      <button className="btn" type="submit">Find parts that fit</button>
    </form>
  );
}
