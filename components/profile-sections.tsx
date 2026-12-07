import { linkUrl, youtubeVideoId, type PaneSection } from "@/lib/pane";
import type { ReactNode } from "react";
import { SectionTrack } from "./section-track";

export function ProfileSections({ sections, onEdit, platform }: {
  sections: PaneSection[];
  onEdit?: (section: string, item?: string) => void;
  platform: (url: string) => ReactNode;
}) {
  return <div className="profile-sections">
    {sections.filter((section) => !section.hidden).map((section) => {
      const items = section.items.filter((item) => !item.hidden);
      return <section key={section.id} className="profile-section" data-section-layout={section.layout} data-spacing={section.spacing} data-style={section.style} data-interaction={section.interaction} aria-label={section.title || "Collection"}>
        {(section.title || onEdit) && <h4>{onEdit ? <button type="button" className="profile-edit-target" onClick={() => onEdit(section.id)}>{section.title || "Untitled section"}</button> : section.title}</h4>}
        <SectionTrack label={section.title || "Collection"} controls={["row", "carousel", "slideshow"].includes(section.layout) && items.length > 1}>
          {items.map((item) => {
            const url = linkUrl(item.url);
            const video = item.kind === "link" && youtubeVideoId(item.url);
            const photo = item.kind === "image" ? linkUrl(item.image) : video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : "";
            const title = item.title || (onEdit ? "New item" : "");
            const content = <>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img draggable={false} src={photo} alt="" loading="lazy" referrerPolicy="no-referrer"/>
              )}
              <span className="profile-block-title">{(item.kind === "social" || item.kind === "link") && platform(item.url)} {title}</span>
              {item.body && <span className="profile-block-body">{item.body}</span>}
            </>;
            const linked = url && item.kind !== "text";
            if (section.layout === "accordion") return <details className="profile-block" key={item.id}>
              <summary>{title || "Details"}</summary>
              <div>{content}{onEdit ? <button type="button" className="profile-edit-target" onClick={() => onEdit(section.id, item.id)}>Edit item</button> :
                linked && <a draggable={false} href={url} target="_blank" rel="noopener noreferrer nofollow">Open link</a>}</div>
            </details>;
            if (onEdit) return <button className="profile-block profile-edit-target" type="button" key={item.id} onClick={() => onEdit(section.id, item.id)}>{content}</button>;
            return linked
              ? <a draggable={false} className="profile-block" key={item.id} href={url} target="_blank" rel="noopener noreferrer nofollow">{content}</a>
              : <div className="profile-block" key={item.id}>{content}</div>;
          })}
        </SectionTrack>
      </section>;
    })}
  </div>;
}
