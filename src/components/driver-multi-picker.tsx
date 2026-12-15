"use client";

import { useState } from "react";
import { cn } from "@/lib/format";

export interface DriverOption {
  number: number;
  code: string;
  fullName: string;
  team: string;
}

export function DriverMultiPicker({
  drivers,
  selected,
  max = 6
}: {
  drivers: DriverOption[];
  selected: number[];
  max?: number;
}) {
  const [values, setValues] = useState<number[]>(selected);

  function add(number: number) {
    if (!number || values.includes(number) || values.length >= max) return;
    setValues((current) => [...current, number]);
  }

  function remove(number: number) {
    setValues((current) => current.filter((value) => value !== number));
  }

  const available = drivers.filter((driver) => !values.includes(driver.number));

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="label">Drivers · {values.length}/{max}</span>
        <button
          type="button"
          className="text-[9px] font-semibold uppercase tracking-[0.08em] text-dim hover:text-ink disabled:opacity-40"
          onClick={() => setValues([])}
          disabled={values.length === 0}
        >
          Clear
        </button>
      </div>

      <div className="flex max-w-[560px] flex-wrap items-center gap-1.5">
        {values.map((number) => {
          const driver = drivers.find((item) => item.number === number);
          if (!driver) return null;
          return (
            <span key={number} className="inline-flex items-center gap-1 rounded-full border border-cyan/50 bg-cyan/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.06em] text-cyan">
              {driver.code}
              <button
                type="button"
                aria-label={`Remove ${driver.code}`}
                className="grid h-3.5 w-3.5 place-items-center rounded-full text-cyan/70 hover:bg-cyan/20 hover:text-white"
                onClick={() => remove(number)}
              >
                ×
              </button>
              <input type="hidden" name="drivers" value={number} />
            </span>
          );
        })}

        <select
          className="field !min-h-7 !py-1 !text-[10px]"
          value=""
          disabled={values.length >= max || available.length === 0}
          onChange={(event) => {
            add(Number(event.target.value));
            event.target.value = "";
          }}
          aria-label="Add a driver"
        >
          <option value="">{values.length >= max ? "Maximum 6 selected" : "+ Add driver"}</option>
          {available.map((driver) => (
            <option key={driver.number} value={driver.number}>
              #{driver.number} {driver.code} · {driver.team}
            </option>
          ))}
        </select>
      </div>
      <span className="text-[9px] text-dim">Select 1–{max} drivers. Two or more enables dominance.</span>
    </div>
  );
}
