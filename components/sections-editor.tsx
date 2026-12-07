"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { linkUrl, newSection, sectionLayouts, type PaneItem, type PaneSection } from "@/lib/pane";
import { Platform } from "./profile";
import { IntegrationFields } from "./integration-fields";
import { Icon, type Glyph } from "./ui";

const makeId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const looseId = "original-links";

function move<T>(items: T[], index: number, offset: number) {
  const next = [...items];
  [next[index], next[index + offset]] = [next[index + offset], next[index]];
  return next;
}

type RowAction = { label: string; icon: Glyph; run: () => void; disabled?: boolean };

function ContentActions({ title, actions, onEdit }: { title: string; actions: RowAction[]; onEdit?: () => void }) {
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMenu(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [menu]);
  return <div className="content-row-menu" ref={root} onBlur={(event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMenu(false);
  }} onKeyDown={(event) => {
    if (event.key === "Escape" && menu) { setMenu(false); trigger.current?.focus(); }
  }}>
    <button type="button" className="content-row-more" ref={trigger} aria-label={`Actions for ${title}`} aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="more" size={17}/></button>
    {menu && <div className="content-row-actions">
      {onEdit && <button type="button" onClick={() => { setMenu(false); onEdit(); }}><Icon name="edit" size={15}/>Edit</button>}
      {actions.map(({ label, icon, run, disabled }) => <button key={label} type="button" disabled={disabled} data-danger={icon === "trash"} onClick={() => {
        setMenu(false);
        trigger.current?.focus();
        run();
      }}><Icon name={icon} size={15}/>{label}</button>)}
    </div>}
  </div>;
}

function ContentRow({ title, subtitle, icon, onEdit, actions }: {
  title: string; subtitle: string; icon: ReactNode; onEdit: () => void; actions: RowAction[];
}) {
  return <article className="content-row">
    <div className="content-row-header">
      <button type="button" className="content-row-toggle" onClick={onEdit}>
        <span className="content-row-icon" aria-hidden="true">{icon}</span>
        <span className="content-row-label"><strong>{title}</strong><small>{subtitle}</small></span>
      </button>
      <ContentActions title={title} actions={actions} onEdit={onEdit}/>
    </div>
  </article>;
}

function DetailPanel({ id, title, back, actions, children }: { id: string; title: string; back: () => void; actions: RowAction[]; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return <div className="content-detail" id={id}>
    <header className="content-detail-header">
      <button type="button" className="content-detail-back" aria-label="Back to content" onClick={back}><Icon name="back" size={17}/></button>
      <h2 ref={heading} tabIndex={-1}>{title}</h2>
      <ContentActions title={title} actions={actions}/>
    </header>
    {children}
  </div>;
}

export function SectionsEditor({ sections, onChange, selected, selectedItem, onSelect }: {
  sections: PaneSection[];
  onChange: (sections: PaneSection[]) => void;
  selected: string;
  selectedItem: string;
  onSelect: (id: string, item?: string) => void;
}) {
  const loose = sections.find((section) => section.id === looseId);
  function replace(section: PaneSection, change: Partial<PaneSection>) {
    onChange(sections.map((entry) => entry.id === section.id ? { ...entry, ...change } : entry));
  }
  function addItem(section?: PaneSection) {
    const item: PaneItem = { id: makeId(), kind: "link", title: "", body: "", url: "", image: "", hidden: false };
    if (section) replace(section, { items: [...section.items, item] });
    else onChange([...sections, { ...newSection(looseId), title: "", items: [item] }]);
    onSelect(section?.id ?? looseId, item.id);
  }
  function itemActions(section: PaneSection, item: PaneItem, index: number): RowAction[] {
    const updateItems = (items: PaneItem[]) => replace(section, { items });
    return [
      { label: "Move up", icon: "up", disabled: index === 0, run: () => updateItems(move(section.items, index, -1)) },
      { label: "Move down", icon: "down", disabled: index === section.items.length - 1, run: () => updateItems(move(section.items, index, 1)) },
      { label: "Duplicate", icon: "copy", disabled: section.items.length >= 30, run: () => updateItems([...section.items.slice(0, index + 1), { ...item, id: makeId() }, ...section.items.slice(index + 1)]) },
      { label: item.hidden ? "Show" : "Hide", icon: item.hidden ? "eye" : "eyeOff", run: () => updateItems(section.items.map((entry) => entry.id === item.id ? { ...entry, hidden: !item.hidden } : entry)) },
      { label: "Delete", icon: "trash", run: () => {
        updateItems(section.items.filter((entry) => entry.id !== item.id));
        if (selectedItem === item.id) backFromItem(section);
      } },
    ];
  }
  function collectionActions(section: PaneSection, index: number): RowAction[] {
    return [
      { label: "Move up", icon: "up", disabled: index === 0, run: () => onChange(move(sections, index, -1)) },
      { label: "Move down", icon: "down", disabled: index === sections.length - 1, run: () => onChange(move(sections, index, 1)) },
      { label: "Duplicate", icon: "copy", disabled: sections.length >= 20, run: () => {
        const copy = { ...section, id: makeId() };
        onChange([...sections.slice(0, index + 1), copy, ...sections.slice(index + 1)]);
      } },
      { label: section.hidden ? "Show" : "Hide", icon: section.hidden ? "eye" : "eyeOff", run: () => replace(section, { hidden: !section.hidden }) },
      { label: "Delete", icon: "trash", run: () => {
        onChange(sections.filter((entry) => entry.id !== section.id));
        if (selected === section.id) onSelect("");
      } },
    ];
  }
  function backFromItem(section: PaneSection) {
    onSelect(section.id === looseId ? "" : section.id);
  }
  function itemRows(section: PaneSection) {
    return section.items.map((item, index) => {
      const address = linkUrl(item.kind === "image" ? item.image : item.url);
      const subtitle = [address ? new URL(address).hostname.replace(/^www\./, "") : item.kind, item.hidden ? "Hidden" : ""].filter(Boolean).join(" · ");
      return <ContentRow key={item.id} title={item.title || "Untitled item"} subtitle={subtitle}
        icon={<Platform url={item.url} fallback={item.kind === "image" ? "image" : "link"} size={17}/>}
        onEdit={() => onSelect(section.id, item.id)} actions={itemActions(section, item, index)}/>;
    });
  }

  const section = sections.find((entry) => entry.id === selected);
  const item = section?.items.find((entry) => entry.id === selectedItem);
  if (section && item) {
    const edit = (change: Partial<PaneItem>) => replace(section, { items: section.items.map((entry) => entry.id === item.id ? { ...entry, ...change } : entry) });
    return <DetailPanel key={item.id} id={`studio-item-${section.id}-${item.id}`} title={item.title || "Untitled item"}
      back={() => backFromItem(section)} actions={itemActions(section, item, section.items.indexOf(item))}>
      <section className="content-detail-group">
        <h3>Content</h3>
        <label className="content-detail-field"><span>Title</span><input maxLength={70} value={item.title} onChange={(event) => edit({ title: event.target.value })}/></label>
        {item.kind === "image" && <label className="content-detail-field"><span>Destination URL (optional)</span><input inputMode="url" spellCheck={false} autoCapitalize="none" maxLength={2048} value={item.url} onChange={(event) => edit({ url: event.target.value })}/></label>}
        {item.kind === "image" && <label className="content-detail-field"><span>Image URL</span><input inputMode="url" maxLength={2048} value={item.image} onChange={(event) => edit({ image: event.target.value })}/></label>}
        {(item.kind === "image" || item.kind === "text") && <label className="content-detail-field"><span>Description</span><textarea maxLength={800} rows={2} value={item.body} onChange={(event) => edit({ body: event.target.value })}/></label>}
        {(item.kind === "link" || item.kind === "social") && <IntegrationFields item={item} onChange={edit}/>}
      </section>
      <section className="content-detail-group">
        <h3>Item type</h3>
        <div className="content-type-options" role="group" aria-label="Content type">
          {([["link", "link", "Link"], ["social", "globe", "Social"], ["text", "edit", "Text"], ["image", "image", "Image"]] as const).map(([kind, icon, label]) =>
            <button key={kind} type="button" aria-pressed={kind === item.kind} onClick={() => edit({ kind })}><Icon name={icon} size={18}/>{label}</button>)}
        </div>
        <label className="content-visibility"><span>Show on your Pane</span><input type="checkbox" checked={!item.hidden} onChange={(event) => edit({ hidden: !event.target.checked })}/></label>
      </section>
    </DetailPanel>;
  }
  if (section && section.id !== looseId) {
    const update = (change: Partial<PaneSection>) => replace(section, change);
    return <DetailPanel key={section.id} id={`studio-section-${section.id}`} title={section.title || "Untitled collection"}
      back={() => onSelect("")} actions={collectionActions(section, sections.indexOf(section))}>
      <section className="content-detail-group">
        <h3>Collection</h3>
        <label className="content-detail-field"><span>Title</span><input maxLength={80} value={section.title} onChange={(event) => update({ title: event.target.value })}/></label>
        <fieldset className="collection-layout-field">
          <legend>Layout</legend>
          <div className="integration-display-options">
            {sectionLayouts.map((layout) => <button key={layout} type="button" className="integration-display-option" data-mode={layout} aria-pressed={section.layout === layout} onClick={() => update({ layout })}>
              <span className="integration-display-diagram" aria-hidden="true"><i/><b/><em/><i/></span>{layout}
            </button>)}
          </div>
        </fieldset>
        {([
          ["spacing", "Spacing", ["compact", "comfortable", "roomy"]],
          ["style", "Style", ["plain", "card", "outline"]],
          ["interaction", "Hover effect", ["none", "lift"]],
        ] as const).map(([key, label, values]) => <fieldset className="collection-layout-field" key={key}>
          <legend>{label}</legend>
          <div className="studio-setting-options">{values.map((value) => <button type="button" key={value} aria-pressed={section[key] === value} onClick={() => update({ [key]: value })}>{value}</button>)}</div>
        </fieldset>)}
      </section>
      <section className="content-detail-group">
        <h3>Items</h3>
        {itemRows(section)}
        <button className="btn btn--secondary" type="button" disabled={section.items.length >= 30} onClick={() => addItem(section)}><Icon name="plus" size={15}/>Add item</button>
      </section>
    </DetailPanel>;
  }
  return <div className="section-editor">
    <div className="content-add-actions">
      <button className="btn btn--secondary" type="button" disabled={sections.length >= (loose ? 20 : 19)} onClick={() => {
        const collection = newSection(makeId());
        const index = sections.findIndex((entry) => entry.id === looseId);
        onChange(index === -1 ? [...sections, collection] : [...sections.slice(0, index), collection, ...sections.slice(index)]);
        onSelect(collection.id);
      }}><Icon name="grid" size={15}/>Add collection</button>
      <button className="btn btn--primary" type="button" disabled={loose ? loose.items.length >= 30 : sections.length >= 20} onClick={() => addItem(loose)}><Icon name="plus" size={16}/>Add</button>
    </div>
    {sections.map((entry, index) => entry.id === looseId ? itemRows(entry) :
      <ContentRow key={entry.id} title={entry.title || "Untitled collection"}
        subtitle={`${entry.layout} · ${entry.items.length} ${entry.items.length === 1 ? "item" : "items"}${entry.hidden ? " · Hidden" : ""}`}
        icon={<Icon name="folder" size={17}/>} onEdit={() => onSelect(entry.id)} actions={collectionActions(entry, index)}/>)}
  </div>;
}
