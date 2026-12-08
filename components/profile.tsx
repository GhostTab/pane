import type { CSSProperties } from "react";
import Link from "next/link";
import { linkKind, linkUrl, themes, youtubeVideoId, type Pane } from "@/lib/pane";
import { Icon, Mark, ProfileImage, type Glyph } from "./ui";
import { ContentActions } from "./content-actions";
import { ProfileSections, type SectionEdit } from "./profile-sections";
import { IntegrationCard } from "./integration-card";
import { detectIntegration } from "@/lib/integrations";
import { fontStylesheet, type FontName } from "@/lib/presentation";
import { typeStyle, typographyVars } from "./presentation-style";

export function Platform({ url, fallback = "link", size = 18 }: { url: string; fallback?: Glyph; size?: number }) {
  const kind = linkKind(url);
  if (kind === "link") return <Icon name={fallback} size={size}/>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img draggable={false} className="platform-icon" src={`/icons/${kind}.svg`} alt="" width={size} height={size}/>;
}

export type ProfileField = "name" | "bio" | "avatar" | "cover";

export function Profile({ pane, compact = false, publicPage = false, onEdit, onEditSection, selected }: { pane: Pane; compact?: boolean; publicPage?: boolean; onEdit?: (field: ProfileField) => void; onEditSection?: SectionEdit; selected?: { section: string; item: string } }) {
  const [ground, ink, surface] = themes[pane.theme].colors;
  const appearance = pane.appearance;
  const style = { "--profile-ground": appearance?.ground ?? ground, "--profile-ink": appearance?.ink ?? ink, "--profile-surface": appearance?.surface ?? surface,
    ...typographyVars("pane-heading", appearance?.heading), ...typographyVars("pane-body", appearance?.body) } as CSSProperties;
  const fonts = [appearance?.heading?.family, appearance?.body?.family,
    ...(pane.sections?.filter((section) => !section.hidden).flatMap((section) => section.items.filter((item) => !item.hidden).map((item) => item.style?.text?.family)) ?? [])
  ].filter((family): family is FontName => Boolean(family));
  const Heading = publicPage ? "h1" : "h3";
  const introduction = pane.bio || (pane.name && pane.role !== "Other" ? pane.role : "");
  const links = publicPage ? pane.links.filter((link) => link.title.trim() && linkUrl(link.url)) : pane.links;
  const classicBlack = pane.theme === "black" && pane.layout === "classic";
  const socials = classicBlack ? Array.from(new Map(links.filter((link) => linkKind(link.url) !== "link").map((link) => [linkKind(link.url), link])).entries()) : [];
  const avatar = <ProfileImage className="profile-avatar" source={pane.avatar} name={pane.name}/>;
  const hero = pane.headerLayout === "hero";
  const banner = pane.headerLayout === "banner";
  const hasCover = pane.headerLayout ? pane.headerLayout === "banner" : pane.layout === "cover" || pane.layout === "showcase";
  const cover = pane.cover && (
    // eslint-disable-next-line @next/next/no-img-element
    <img draggable={false} className="profile-cover" src={pane.cover} alt="" width={900} height={350} data-source={pane.cover.startsWith("/images/") ? "illustration" : "client"} data-subject="profile cover artwork"/>
  );
  return (
    <div className={`profile profile--${pane.layout} ${compact ? "profile--compact" : ""} ${publicPage ? "profile--public" : ""}`} data-theme={pane.theme} style={style}
      data-header-layout={pane.headerLayout} data-font={appearance?.font} data-background={appearance?.background} data-buttons={appearance?.buttons}
      data-border={appearance?.border} data-shadow={appearance?.shadow} data-entrance={appearance?.entrance}
      data-hover={appearance?.hover} data-ambient={appearance?.ambient} data-scroll={appearance?.scroll}>
      <div className="profile-inner">
        {fonts.length > 0 && (
          <link rel="stylesheet" href={fontStylesheet(fonts)}/>
        )}
        <div className="profile-header" data-motion-key="header">
        {hero && <div className="profile-hero-media">{onEdit
          ? <button type="button" className="profile-hero-edit profile-edit-target" aria-label="Edit hero photo" onClick={() => onEdit("avatar")}>{avatar}</button>
          : avatar}</div>}
        {hasCover && (onEdit ? <button type="button" className="profile-cover profile-cover-edit profile-edit-target" aria-label="Edit cover image" onClick={() => onEdit("cover")}>{cover || "Add cover image"}</button>
          : cover || (banner && <div className="profile-cover profile-cover-placeholder" aria-hidden="true"/>))}
        <header className="profile-intro">
          {!hero && (onEdit ? <button type="button" className="profile-edit-target profile-avatar-edit" aria-label="Edit profile photo" onClick={() => onEdit("avatar")}>{avatar}</button> : avatar)}
          <Heading style={typeStyle(appearance?.heading)}>{onEdit ? <button type="button" className="profile-edit-target" aria-label="Edit display name" onClick={() => onEdit("name")}>{pane.name || "Your name"}</button> : pane.name || "Your name"}</Heading>
          {(introduction || onEdit) && <p style={typeStyle(appearance?.body)}>{onEdit ? <button type="button" className="profile-edit-target" aria-label="Edit bio" onClick={() => onEdit("bio")}>{introduction || "Add a bio"}</button> : introduction}</p>}
          {socials.length > 0 && <div className="profile-socials" aria-label="Social links">
            {socials.map(([platform, link]) => publicPage
              ? <a draggable={false} key={platform} href={linkUrl(link.url)} aria-label={platform === "youtube" ? "YouTube" : platform} target="_blank" rel="noopener noreferrer nofollow"><Platform url={link.url}/></a>
              : onEditSection ? <button key={platform} className="profile-edit-target" type="button" aria-label={`Edit ${platform} link`} onClick={() => onEditSection("original-links", link.id)}><Platform url={link.url}/></button>
                : <span key={platform}><Platform url={link.url}/></span>)}
          </div>}
        </header>
        </div>
        {pane.sections ? <ProfileSections sections={pane.sections} onEdit={onEditSection} selected={selected}/> : <div className="profile-links">
          {links.map((link, index) => {
            const detected = detectIntegration(link.url);
            const edit = onEditSection && (() => onEditSection("original-links", link.id));
            const wrap = (card: React.ReactNode) => !onEditSection ? card : <div className="pane-custom-slot" key={link.id} data-motion-key={"item:original-links:" + link.id}>
              {card}<ContentActions preview title={link.title || "Link"} onEdit={edit} actions={[{ label: "Appearance", icon: "palette", run: () => onEditSection("original-links", link.id, true) }]}/>
            </div>;
            if (!compact && detected && !["website", "youtube"].includes(detected.platform) && (publicPage || onEditSection)) {
              return wrap(<IntegrationCard key={link.id} item={{ ...link, kind: "link", body: "", image: "", hidden: false }}
                onEdit={edit}/>);
            }
            const fallback = pane.role === "Artist" ? (["image", "mail", "shop"] as const)[index] : undefined;
            const video = classicBlack ? youtubeVideoId(link.url) : "";
            const title = link.title.trim() || link.url.trim() || "New link";
            const className = video ? "profile-link profile-link--video" : "profile-link";
            const content = video ? <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img draggable={false} className="profile-video-thumbnail" src={`https://i.ytimg.com/vi/${video}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" referrerPolicy="no-referrer"/>
              <span className="profile-video-label"><strong>{title}</strong><small><Platform url="https://youtube.com" size={13}/>YouTube video</small></span>
              <Icon name="upRight" size={17}/>
            </> : <><span className="profile-link-icon"><Platform url={link.url} fallback={fallback} size={compact ? 15 : 20}/></span><span>{title}</span><Icon name="upRight" size={compact ? 13 : 17}/></>;
            if (onEditSection) return wrap(<button type="button" className={`${className} profile-edit-target`} key={link.id} onClick={edit}>{content}</button>);
            return publicPage
              ? <a draggable={false} className={className} key={link.id} href={linkUrl(link.url)} target="_blank" rel="noopener noreferrer nofollow">{content}</a>
              : <div className={className} key={link.id}>{content}</div>;
          })}
          {!publicPage && !links.length && <div className="profile-empty"><Icon name="link" size={17}/>Your links appear here</div>}
        </div>}
        <div className="profile-credit" data-motion-key="credit">
          {publicPage ? <Link href="/" draggable={false}><Mark size={13}/>Made with Pane</Link> : <span><Mark size={11}/>Made with Pane</span>}
        </div>
      </div>
    </div>
  );
}

export function BrowserBar({ slug }: { slug: string }) {
  return <div className="browser-bar">
    <span className="browser-dots" aria-hidden="true"><i/><i/><i/></span>
    <span className="browser-address"><Icon name="lock" size={11}/> /p/{slug || "your-name"}</span>
    <Icon name="upRight" size={15}/>
  </div>;
}
