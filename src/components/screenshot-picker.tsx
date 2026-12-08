"use client";

import { useEffect, useMemo, useRef } from "react";
import { X } from "lucide-react";

type Props = { id: string; file: File | null; onChange: (file: File | null) => void; disabled?: boolean };

export function ScreenshotPicker({ id, file, onChange, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    onChange(null);
  }

  return <div className="mt-5">
    <label htmlFor={id} className="block text-xs font-medium text-slate-400">Proof screenshot <span className="font-normal text-slate-600">(required · PNG, JPEG or WebP)</span></label>
    <input ref={inputRef} id={id} type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={event => onChange(event.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-500/20 file:px-3 file:py-2 file:text-sm file:text-violet-200"/>
    {preview && <div className="relative mt-3 inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview} alt="Selected proof screenshot" className="max-h-48 w-auto max-w-full rounded-lg border border-slate-700"/>
      <button type="button" onClick={clear} disabled={disabled} aria-label="Remove screenshot" className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/80 text-slate-200"><X size={14}/></button>
    </div>}
  </div>;
}
