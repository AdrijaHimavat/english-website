"use client";
import {useState} from "react";
import {Check, Copy} from "lucide-react";

export function CopyPrompt({text, label}: {text: string; label: string}) {
  const [state, setState] = useState<"" | "done" | "blocked">("");
  return (
    <button type="button" className="gm-copy" aria-label={label} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("blocked"); }
      setTimeout(() => setState(""), 2500);
    }}>
      {state === "done" ? <Check size={15}/> : <Copy size={15}/>}
      <span aria-live="polite">{state === "done" ? "Copied" : state === "blocked" ? "Select the text to copy" : "Copy"}</span>
    </button>
  );
}
