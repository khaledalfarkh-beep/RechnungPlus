"use client";
import { Printer } from "lucide-react";
import { btn } from "./ui";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className={btn.primary}>
      <Printer size={15} /> Drucken / als PDF speichern
    </button>
  );
}
