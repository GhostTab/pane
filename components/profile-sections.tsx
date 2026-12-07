import { linkUrl, type PaneSection } from "@/lib/pane";
import { IntegrationCard } from "./integration-card";
import { SectionTrack } from "./section-track";

export function ProfileSections({ sections, onEdit }: {
  sections: PaneSection[];
  onEdit?: (section: string, item?: string) => void;
}) {
  return <div className="profile-sections">
    {sections.filter((section) => !section.hidden).map((section) => {
      const items = section.items.filter((item) => !item.hidden);
      return <section key={section.id} className="profile-section" data-section-layout={section.layout} data-spacing={section.spacing} data-style={section.style} data-interaction={section.interaction} aria-label={section.title || "Collection"}>
        {(section.title || onEdit) && <h4>{onEdit ? <button type="button" className="profile-edit-target" onClick={() => onEdit(section.id)}>{section.title || "Untitled section"}</button> : section.title}</h4>}
        <SectionTrack label={section.title || "Collection"} controls={["row", "carousel", "slideshow"].includes(section.layout) && items.length > 1}>
          {items.map((item) => {
            const url = linkUrl(item.url);
            const photo = item.kind === "image" && linkUrl(item.image);
            const title = item.title || (onEdit ? "New item" : "");
            if (item.kind === "link" || item.kind === "social") {
              const card = <IntegrationCard item={item} onEdit={onEdit && (() => onEdit(section.id, item.id))}/>;
              return section.layout === "accordion" && item.display !== "embed"
                ? <details className="profile-block" key={item.id}><summary>{title || item.metadata?.title || "Details"}</summary>{card}</details>
                : <div className="profile-integration-slot" key={item.id}>{card}</div>;
            }
            const content = <>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img draggable={false} src={photo} alt="" loading="lazy" referrerPolicy="no-referrer"/>
              )}
              <span className="profile-block-title">{title}</span>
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
