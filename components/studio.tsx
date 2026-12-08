"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { headerLayouts, isSlug, layouts, linkUrl, paneSections, visiblePane, type HeaderLayout, type Layout, type Pane } from "@/lib/pane";
import { ImageField } from "./editor-fields";
import { SectionsEditor } from "./sections-editor";
import { usePreviewMotion } from "./use-preview-motion";
import { StudioAppearance } from "./studio-appearance";
import { Profile, type ProfileField } from "./profile";
import { Action, Brand, Icon, ProfileImage, type Glyph } from "./ui";

const tabs = [
  { label: "Content", icon: "link" },
  { label: "Design", icon: "palette" },
] satisfies { label: string; icon: Glyph }[];
const sections = ["Content", "Design", "Layout", "Effects", "Analytics", "Settings"];

function LayoutShape({ layout }: { layout: Layout }) {
  return <span aria-hidden="true" className={`layout-shape layout-shape--${layout}`}><i/><b/><em/><em/><em/><em/></span>;
}

export function Studio({ initial, initialPublished = null, metrics = null, customDomain = "", demo = false }: {
  initial: Pane;
  initialPublished?: Pane | null;
  metrics?: { views: number; clicks: number; sessions: number } | null;
  customDomain?: string;
  demo?: boolean;
}) {
  const [pane, setPane] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [published, setPublished] = useState(initialPublished);
  const [tab, setTab] = useState("Content");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedItem, setSelectedItem] = useState("");
  function selectContent(section: string, item = "") {
    setSelectedSection(section);
    setSelectedItem(item);
  }
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");
  const [copied, setCopied] = useState(false);
  const draftChanged = JSON.stringify(saved) !== JSON.stringify(pane);
  const needsPublish = !published || JSON.stringify(visiblePane(published)) !== JSON.stringify(visiblePane(pane));
  const privatePage = pane.settings?.visibility === "private";
  const settings: NonNullable<Pane["settings"]> = pane.settings ?? { visibility: "public", seoTitle: "", seoDescription: "" };
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const profileDialog = useRef<HTMLDialogElement>(null);
  const [profileField, setProfileField] = useState<ProfileField>("name");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const mobile = matchMedia("(max-width: 720px)");
    const closeOnWideScreen = () => { if (!mobile.matches) setMenuOpen(false); };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
    };
    mobile.addEventListener("change", closeOnWideScreen);
    window.addEventListener("keydown", dismiss);
    return () => { mobile.removeEventListener("change", closeOnWideScreen); window.removeEventListener("keydown", dismiss); };
  }, [menuOpen]);
  const shareInput = useRef<HTMLInputElement>(null);
  const path = `/p/${pane.slug}`;
  const draftKey = `pane-studio-draft:${pane.slug}`;
  const pendingPane = useRef(initial);
  const preview = useRef<HTMLDivElement>(null);
  usePreviewMotion(preview);
  const saving = useRef(false);
  useEffect(() => {
    if (demo) return;
    const timer = window.setTimeout(() => {
      try {
        const cached = JSON.parse(sessionStorage.getItem(draftKey) || "null") as { base: Pane; pane: Pane } | null;
        if (cached && pendingPane.current === initial && JSON.stringify(cached.base) === JSON.stringify(initial)) {
          pendingPane.current = cached.pane;
          setPane(cached.pane);
        }
      } catch { /* Server draft remains available. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [demo, draftKey, initial]);
  const [shareUrl, setShareUrl] = useState(path);
  const update = (change: Partial<Pane>) => {
    setStatus("");
    setError("");
    const next = { ...pendingPane.current, ...change };
    pendingPane.current = next;
    setPane(next);
    if (!demo) {
      try { sessionStorage.setItem(draftKey, JSON.stringify({ base: saved, pane: next })); } catch { /* Server autosave still runs. */ }
    }
  };
  const imageBusy = (active: boolean) => setUploads((count) => count + (active ? 1 : -1));
  function editProfile(field: ProfileField) {
    setProfileField(field);
    requestAnimationFrame(() => profileDialog.current?.showModal());
  }

  function openShare(slug = pane.slug) {
    setShareUrl(customDomain || new URL(`/p/${slug}`, window.location.origin).href);
    setCopied(false);
    dialog.current?.showModal();
  }

  async function save(publish: boolean, automatic = false) {
    if (saving.current || uploads) return;
    const links = pane.links.filter((link) => link.title.trim() || link.url.trim());
    if (publish && settings.username !== undefined && !isSlug(settings.username)) {
      setError("Use 1–32 lowercase letters, numbers, or hyphens for your username. Start and end with a letter or number.");
      setTab("Settings");
      setMobileView("edit");
      return;
    }
    if (publish && (!pane.name.trim() || links.some((link) => !link.title.trim() || !linkUrl(link.url)) ||
      pane.sections?.some((section) => !section.hidden && section.items.some((item) => !item.hidden &&
        ((["link", "social"].includes(item.kind) && (!item.title.trim() || !linkUrl(item.url))) ||
          (["image", "video"].includes(item.kind) && !linkUrl(item.image))))))) {
      setError("Add a display name and give each link a title and a valid URL.");
      setMobileView("edit");
      return;
    }
    saving.current = true;
    setBusy(true);
    setStatus("");
    setError("");
    try {
      const response = await fetch("/api/pane", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pane: { ...pane, links }, publish }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (pendingPane.current === pane) {
        pendingPane.current = result.pane;
        setPane(result.pane);
      } else if (pendingPane.current.slug !== result.pane.slug) {
        pendingPane.current = { ...pendingPane.current, slug: result.pane.slug };
        setPane(pendingPane.current);
      }
      setSaved(result.pane);
      try {
        if (pendingPane.current === result.pane) sessionStorage.removeItem(draftKey);
        else {
          sessionStorage.removeItem(draftKey);
          sessionStorage.setItem(`pane-studio-draft:${result.pane.slug}`, JSON.stringify({ base: result.pane, pane: pendingPane.current }));
        }
      } catch { /* The saved draft is on the server. */ }
      if (publish) {
        setPublished(result.pane);
        if (result.pane.settings?.visibility !== "private") openShare(result.pane.slug);
      }
      setStatus(publish ? "Page published" : "Draft saved");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Your changes couldn’t be saved. Try again.");
      if (automatic) setStatus("Draft not saved");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }
  const autosave = useEffectEvent(() => void save(false, true));
  useEffect(() => {
    if (demo || !draftChanged || uploads || busy || error) return;
    const timer = window.setTimeout(() => autosave(), 850);
    return () => window.clearTimeout(timer);
  }, [pane, demo, draftChanged, uploads, busy, error]);

  async function exit() {
    try {
      const response = await fetch("/api/account", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signout" }),
      });
      if (!response.ok) throw new Error();
      window.location.replace("/");
    } catch {
      setError("Couldn’t sign out. Try again.");
    }
  }

  function studioActions(inMenu = false) {
    return <div className="studio-actions">
        {demo ? <Action href="/start" arrow>Create your Pane</Action> : <>
          <span className="saved-state" role="status"><span data-live={!needsPublish}/>{status || (draftChanged ? "Unsaved changes" : !needsPublish ? "Published" : "Draft")}</span>
          {draftChanged && <button type="button" className="btn btn--secondary draft-save" onClick={() => save(false)} disabled={busy || uploads > 0}>Save draft</button>}
          <button type="button" className="btn btn--primary" onClick={() => {
            if (inMenu) setMenuOpen(false);
            if (needsPublish) void save(true);
            else openShare();
          }} disabled={busy || uploads > 0 || (privatePage && !needsPublish)}>
            {busy ? "Saving…" : privatePage ? (needsPublish ? "Apply privacy" : "Private page") : needsPublish ? "Publish page" : "Share page"}<Icon name={needsPublish ? "upRight" : "share"} size={17}/>
          </button>
          <button type="button" className={inMenu ? "btn btn--secondary studio-menu-signout" : "icon-button signout"} aria-label="Sign out" onClick={() => { if (inMenu) setMenuOpen(false); void exit(); }} disabled={busy}>{inMenu && "Sign out"}<Icon name="logout" size={18}/></button>
        </>}
      </div>;
  }

  return <div className="studio-shell" data-mobile-view={mobileView} data-menu-open={menuOpen}>
    <button ref={menuButton} className="icon-button studio-menu-trigger" type="button" aria-label={menuOpen ? "Close Studio menu" : "Open Studio menu"} aria-expanded={menuOpen} aria-controls="studio-menu" onClick={(event) => {
      if (!menuOpen) event.currentTarget.closest<HTMLElement>(".studio-shell")?.style.setProperty("--studio-menu-scroll", `${window.scrollY}px`);
      setMenuOpen(!menuOpen);
    }}><Icon name={menuOpen ? "close" : "menu"} size={20}/></button>
    <aside id="studio-menu" className="studio-menu" aria-label="Studio menu" hidden={!menuOpen}>
      <header className="studio-menu-head"><div className="studio-identity"><Brand/><span className="studio-label">Studio</span></div></header>
      {studioActions(true)}
    </aside>
    <div className="studio-sheet" inert={menuOpen}>
    <header className="studio-top">
      <a className="skip-link" href="#main">Skip to editor</a>
      <div className="studio-identity"><Brand/><span className="studio-divider"/><span className="studio-label">Studio</span></div>
      {studioActions()}
    </header>
    {error && <div className="studio-error" role="alert">{error}</div>}
    <nav className="studio-mobile-toggle" aria-label="Studio tools">
      {tabs.map(({ label, icon }) => <button type="button" key={label} aria-pressed={mobileView === "edit" && tab === label} onClick={() => { setTab(label); setMobileView("edit"); }}><Icon name={icon} size={20}/>{label}</button>)}
      <button type="button" aria-pressed={mobileView === "preview"} onClick={() => setMobileView("preview")}><Icon name="phone" size={20}/>Preview</button>
    </nav>
    <main id="main" className="studio-main">
      <div className="studio-edit">
        <div className="studio-edit-inner" data-enter="">
          <header className="studio-edit-head">
            <ProfileImage source={pane.avatar} name={pane.name} className="studio-avatar"/>
            <div>
              <h1>{pane.name || "Your page"}</h1>
              {published && published.settings?.visibility !== "private" ? <Link href={path} className="m-link" target="_blank">{path}<Icon name="upRight" size={14}/></Link> : <span>{path}</span>}
            </div>
          </header>
          <nav className="studio-section-nav" aria-label="Editing sections">
            {sections.map((label) => <button type="button" key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}
          </nav>
          <div className="studio-panel" key={tab}>
            {tab === "Content" && <>
              <SectionsEditor sections={paneSections(pane)} selected={selectedSection} selectedItem={selectedItem} onSelect={selectContent} onChange={(sections) => update({ sections, links: [] })}/>
            </>}
            {tab === "Design" && <StudioAppearance pane={pane} effects={false} update={update}/>}
            {tab === "Layout" && <>
              <div className="studio-section-heading"><h2>Header layout</h2></div>
              <div className="studio-header-options" role="group" aria-label="Header layout">
                {(Object.keys(headerLayouts) as HeaderLayout[]).map((headerLayout) => <button type="button" className="layout-option"
                  aria-pressed={headerLayout === (pane.headerLayout ?? (pane.layout === "cover" || pane.layout === "showcase" ? "banner" : "classic"))}
                  key={headerLayout} onClick={() => update({ headerLayout })}>
                  <span className="studio-header-thumb" data-header={headerLayout} aria-hidden="true"><i/><b/></span>
                  <strong>{headerLayouts[headerLayout]}</strong>
                </button>)}
              </div>
              <div className="studio-section-heading layout-heading"><h2>Profile layout</h2><p>Section layouts are set individually in Content.</p></div>
              <div className="layout-options" aria-label="Layout">
                {(Object.keys(layouts) as Layout[]).map((layout) => <button type="button" className="layout-option" aria-pressed={layout === pane.layout} key={layout} onClick={() => update({ layout })}>
                  <LayoutShape layout={layout}/><strong>{layouts[layout].name}</strong><span>{layouts[layout].description}</span>
                </button>)}
              </div>
            </>}
            {tab === "Effects" && <StudioAppearance pane={pane} effects update={update}/>}
            {tab === "Settings" && <>
              <div className="studio-section-heading"><h2>Settings</h2></div>
              <div className="field-stack studio-settings-fields">
                <label>Username<input maxLength={32} autoCapitalize="none" spellCheck={false} value={settings.username ?? pane.slug} onChange={(event) => update({ settings: { ...settings, username: event.target.value } })}/></label>
                <label>Address after publishing<input value={`/p/${settings.username ?? pane.slug}`} readOnly/></label>
                <label>Custom domain<input value={customDomain || "No domain assigned"} readOnly/></label>
                {!customDomain && <p>A domain can be assigned once it points to this Pane deployment.</p>}
                {settings.username !== undefined && settings.username !== pane.slug && <p>Publishing this username changes your public link. The old address will stop working.</p>}
                <fieldset className="studio-visibility-field">
                  <legend>Visibility</legend>
                  <div className="content-type-options studio-visibility-options">
                    {(["public", "unlisted", "private"] as const).map((visibility) => <button key={visibility} type="button"
                      aria-pressed={settings.visibility === visibility} onClick={() => update({ settings: { ...settings, visibility } })}>
                      <Icon name={visibility === "public" ? "globe" : visibility === "unlisted" ? "link" : "lock"} size={15}/>{visibility}
                    </button>)}
                  </div>
                </fieldset>
                <label>Search title<input maxLength={70} value={settings.seoTitle} onChange={(event) => update({ settings: { ...settings, seoTitle: event.target.value } })}/></label>
                <label>Search description<textarea rows={3} maxLength={160} value={settings.seoDescription} onChange={(event) => update({ settings: { ...settings, seoDescription: event.target.value } })}/></label>
              </div>
            </>}
            {tab === "Analytics" && <>
              <div className="studio-section-heading"><h2>Analytics</h2><p>Last 30 days</p></div>
              {metrics ? <dl className="studio-metrics">
                <div><dt>Page views</dt><dd>{metrics.views.toLocaleString()}</dd></div>
                <div><dt>Link clicks</dt><dd>{metrics.clicks.toLocaleString()}</dd></div>
                <div><dt>Visitor sessions</dt><dd>{metrics.sessions.toLocaleString()}</dd></div>
              </dl> : <p>Analytics are unavailable.</p>}
            </>}
          </div>
        </div>
      </div>
      <aside className="studio-preview" aria-label="Live page preview">
        <div className="preview-toolbar">
          <span><i/>Live phone preview</span>
        </div>
        <div className="studio-device studio-device--mobile app-frame" data-visual="app">
          <div className="studio-device-edge" aria-hidden="true"><span/></div>
          <div className="studio-device-content" ref={preview}><Profile pane={{ ...pane, avatar: avatarPreview || pane.avatar, cover: coverPreview || pane.cover }} selected={{ section: selectedSection, item: selectedItem }} onEdit={editProfile} onEditSection={(section, item, appearance) => {
            setTab("Content");
            setMobileView("edit");
            selectContent(section, item);
            if (item) requestAnimationFrame(() => {
              const panel = document.getElementById("studio-item-" + section + "-" + item);
              if (!appearance) { panel?.querySelector("input")?.focus(); return; }
              const settings = panel?.querySelector<HTMLDetailsElement>(".pane-card-settings");
              if (settings) settings.open = true;
              settings?.querySelector("summary")?.focus();
            });
          }}/></div>
        </div>
      </aside>
    </main>
    </div>
    <dialog ref={profileDialog} className="publish-dialog studio-profile-dialog" aria-labelledby="studio-profile-heading" onCancel={(event) => { if (uploads) event.preventDefault(); }}>
      <h2 id="studio-profile-heading">{{ name: "Display name", bio: "Bio", avatar: "Profile photo", cover: "Cover image" }[profileField]}</h2>
      <div className="field-stack" key={profileField}>
        {profileField === "name" && <label>Display name<input value={pane.name} maxLength={48} onInput={(event) => update({ name: event.currentTarget.value })}/></label>}
        {profileField === "bio" && <label>Bio <span className="field-optional">{pane.bio.length}/160</span><textarea value={pane.bio} maxLength={160} rows={3} onInput={(event) => update({ bio: event.currentTarget.value })}/></label>}
        {profileField === "avatar" && <ImageField value={avatarPreview || pane.avatar} name={pane.name} onChange={(avatar) => update({ avatar })} onBusy={imageBusy} onPreview={setAvatarPreview}/>}
        {profileField === "cover" && <ImageField value={coverPreview || pane.cover} name={pane.name} cover onChange={(cover) => update({ cover })} onBusy={imageBusy} onPreview={setCoverPreview}/>}
      </div>
      <div className="form-actions"><button className="btn btn--primary" type="button" disabled={uploads > 0} onClick={() => profileDialog.current?.close()}>Done</button></div>
    </dialog>
    <dialog className="publish-dialog share-dialog" ref={dialog} aria-labelledby="publish-heading" aria-describedby="share-description">
      <button className="icon-button close-dialog" type="button" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close"/></button>
      <span className="publish-check" aria-hidden="true"><Icon name="share" size={22}/></span>
      <h2 id="publish-heading">Share your Pane</h2>
      <p id="share-description">Anyone with this link can view your page.</p>
      <label htmlFor="published-address">Public link</label>
      <div className="publish-url"><input id="published-address" readOnly ref={shareInput} value={shareUrl}/><button className="btn btn--primary" type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(shareUrl); setCopied(true); }
        catch { shareInput.current?.select(); }
      }}><Icon name={copied ? "check" : "copy"} size={16}/>{copied ? "Copied" : "Copy link"}</button></div>
      <span className="sr-only" role="status">{copied ? "Link copied to clipboard." : ""}</span>
      <Link className="m-link" href={path} target="_blank">Open your page <Icon name="upRight" size={15}/></Link>
    </dialog>
  </div>;
}
