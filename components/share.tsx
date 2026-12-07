"use client";

import { useState } from "react";
import { Icon } from "./ui";

export function Share({ path }: { path: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    const url = new URL(path, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage(url);
    }
  }
  return <div className="share-control">
    <button type="button" className="icon-button" onClick={share} aria-label="Share this page"><Icon name="share" size={19}/></button>
    {message && <span role="status">{message}</span>}
  </div>;
}
