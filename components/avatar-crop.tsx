"use client";

import { useEffect, useId, useRef, useState } from "react";
import { uploadImage } from "@/lib/pane";

export function AvatarCrop({ file, onCancel, onApply }: { file: File; onCancel: () => void; onApply: (photo: string) => void }) {
  const title = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [crop, setCrop] = useState({ zoom: 1, x: .5, y: .5 });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    if (!dialog.current?.open) dialog.current?.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shortest = Math.min(size.width, size.height);
  const width = size.width / shortest * crop.zoom * 100;
  const height = size.height / shortest * crop.zoom * 100;

  return <dialog ref={dialog} className="publish-dialog avatar-crop" aria-labelledby={title} onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}>
    <h2 id={title}>Crop your photo</h2>
    <p>Adjust how your photo sits inside the circle.</p>
    <div className="avatar-crop-frame">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={image} alt="Crop preview" draggable={false} onLoad={(event) => {
        setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight });
        setReady(true);
      }} onError={() => setError("This photo couldn’t open. Try a JPG or PNG.")}
      style={{ width: `${width}%`, height: `${height}%`, left: `${(100 - width) * crop.x}%`, top: `${(100 - height) * crop.y}%` }}/>
    </div>
    <div className="avatar-crop-controls">
      <label>Zoom<input type="range" min={1} max={3} step={.01} value={crop.zoom} disabled={!ready || busy} onChange={(event) => setCrop({ ...crop, zoom: Number(event.target.value) })}/></label>
      <label>Horizontal position<input type="range" min={0} max={1} step={.01} value={crop.x} disabled={!ready || busy || width <= 100} onChange={(event) => setCrop({ ...crop, x: Number(event.target.value) })}/></label>
      <label>Vertical position<input type="range" min={0} max={1} step={.01} value={crop.y} disabled={!ready || busy || height <= 100} onChange={(event) => setCrop({ ...crop, y: Number(event.target.value) })}/></label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions">
      <button className="btn btn--secondary" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      <button className="btn btn--primary" type="button" disabled={!ready || busy} onClick={async () => {
        setBusy(true);
        try { onApply(await uploadImage(file, 360, crop)); }
        catch { setError("The crop couldn’t be applied. Try again."); setBusy(false); }
      }}>Use photo</button>
    </div>
  </dialog>;
}
