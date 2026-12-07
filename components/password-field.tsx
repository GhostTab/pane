"use client";

import { useId, useRef, useState } from "react";
import { Icon } from "./ui";

export function PasswordField({ label = "Password", name = "password", isNew = false }: {
  label?: string; name?: string; isNew?: boolean;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);

  function toggle() {
    const input = field.current;
    const selection = input && document.activeElement === input ? [input.selectionStart, input.selectionEnd] as const : null;
    setVisible(!visible);
    if (selection) requestAnimationFrame(() => {
      if (document.activeElement === input) input?.setSelectionRange(...selection);
    });
  }

  return <div className="password-field">
    <label htmlFor={id}>{label}</label>
    <div className="password-input">
      <input ref={field} id={id} name={name} type={visible ? "text" : "password"} required maxLength={128}
        minLength={isNew ? 8 : undefined} aria-describedby={isNew ? `${id}-hint` : undefined}
        autoComplete={isNew ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false}/>
      <button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-controls={id}
        onPointerDown={(event) => { if (document.activeElement === field.current) event.preventDefault(); }} onClick={toggle}>
        <Icon name={visible ? "eyeOff" : "eye"} size={19}/>
      </button>
    </div>
    {isNew && <small id={`${id}-hint`}>Use at least 8 characters.</small>}
  </div>;
}
