"use client";

import { concepts, domains } from "@/data";
import { edges } from "@/lib/graph";
import { useUniverse } from "@/lib/store";

export function Stats() {
  const explored = useUniverse((s) => s.explored.size);
  const fields = useUniverse((s) => s.fields);
  const rows: [string, string | number][] = [
    ["Concepts", concepts.length],
    ["Connections", edges.length],
    ["Domains", domains.length],
    ["Explored", explored],
    ["Fields closed", fields],
  ];
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-0.5 text-[13px]">
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-dim">{name}</dt>
          <dd className="text-right font-medium tabular-nums" data-stat={name}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
