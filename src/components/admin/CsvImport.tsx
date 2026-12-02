"use client";

import { useRef, useState, useTransition } from "react";
import { importProducts, type ImportRow } from "@/app/admin/actions";

const TEMPLATE =
  'name,category,unit,price,mrp,stock\nToor Dal,"Atta, Rice & Dal",1 kg,160,175,25\nParle-G Biscuit,Snacks & Biscuits,1 pack,10,10,100\n';

/** Simple CSV parser that handles quoted values ("Rice, Basmati"). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function CsvImport() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    file.text().then((text) => {
      const [header, ...lines] = parseCsv(text.replace(/^﻿/, ""));
      const idx = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
      const [iName, iCat, iUnit, iPrice, iMrp, iStock] = ["name", "category", "unit", "price", "mrp", "stock"].map(idx);
      if (iName < 0 || iPrice < 0) {
        setMsg("The first row must have at least the columns: name, price");
        return;
      }
      const rows: ImportRow[] = lines.map((l) => ({
        name: (l[iName] ?? "").trim(),
        category: iCat >= 0 ? (l[iCat] ?? "").trim() : "",
        unit: iUnit >= 0 ? (l[iUnit] ?? "").trim() : "",
        price: Number(l[iPrice]),
        mrp: iMrp >= 0 && l[iMrp]?.trim() ? Number(l[iMrp]) : null,
        stock: iStock >= 0 ? Number(l[iStock]) || 0 : 0,
      }));
      if (!confirm(`Import ${rows.length} products? Existing products with the same name will be updated.`)) return;
      start(async () => {
        const r = await importProducts(rows);
        setMsg("error" in r ? r.error : `Done: ${r.added} added, ${r.updated} updated.`);
      });
    });
  }

  return (
    <div className="flex items-center gap-2">
      <a
        className="text-xs text-brand-700 underline"
        href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`}
        download="products-template.csv"
      >
        CSV template
      </a>
      <button className="btn btn-outline" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? "Importing…" : "⬆ Import CSV"}
      </button>
      <input ref={input} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
      {msg && <span className="text-sm text-stone-600">{msg}</span>}
    </div>
  );
}
