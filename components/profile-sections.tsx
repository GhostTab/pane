import { linkUrl, type PaneItem, type PaneSection } from "@/lib/pane";
import { IntegrationCard } from "./integration-card";
import { cardProps } from "./presentation-style";
import { SectionTrack } from "./section-track";
import { ContentActions } from "./content-actions";

export type SectionEdit = (section: string, item?: string, appearance?: boolean) => void;

function StandaloneCard({ item, edit }: { item: PaneItem; edit?: () => void }) {
  const media = item.kind !== "text" && linkUrl(item.image);
  const destination = item.kind === "image" && linkUrl(item.url);
  const props = cardProps(item.style, Boolean(media));
  const content = <>
    {media && (item.kind === "video" ? <video className="pane-card-media" src={media}
      poster={linkUrl(item.style?.thumbnail ?? "") || undefined} controls={!item.style?.autoplay || item.style.controls !== false}
      autoPlay={Boolean(item.style?.autoplay)} muted={Boolean(item.style?.autoplay)} loop={Boolean(item.style?.loop)} playsInline
      preload="metadata" aria-label={item.title || "Video"}/>
      : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pane-card-media" draggable={false} src={media} alt={item.title} loading="lazy" referrerPolicy="no-referrer"/>
      ))}
    {(item.title || item.body) && <div className="pane-card-caption">
      {item.title && <span className="profile-block-title">{item.title}</span>}
      {item.body && <span className="profile-block-body">{item.body}</span>}
    </div>}
  </>;
  if (edit && item.kind !== "video") return <button type="button" className="profile-block pane-custom-card profile-edit-target" {...props} onClick={edit}>{content}</button>;
  return destination
    ? <a className="profile-block pane-custom-card" {...props} href={destination} draggable={false} target="_blank" rel="noopener noreferrer nofollow">{content}</a>
    : <div className="profile-block pane-custom-card" {...props}>{content}</div>;
}

export function ProfileSections({ sections, onEdit, selected }: {
  sections: PaneSection[];
  onEdit?: SectionEdit;
  selected?: { section: string; item: string };
}) {
  return <div className="profile-sections">
    {sections.filter((section) => !section.hidden).map((section) => {
      const items = section.items.filter((item) => !item.hidden);
      return <section key={section.id} className="profile-section" data-section-layout={section.layout} data-spacing={section.spacing} data-style={section.style} data-interaction={section.interaction} aria-label={section.title || "Collection"}>
        {(section.title || onEdit) && <h4 data-motion-key={"title:" + section.id}>{onEdit ? <button type="button" className="profile-edit-target" onClick={() => onEdit(section.id)}>{section.title || "Untitled section"}</button> : section.title}</h4>}
        <SectionTrack label={section.title || "Collection"} controls={["row", "carousel", "slideshow"].includes(section.layout) && items.length > 1}>
          {items.map((item) => {
            const edit = onEdit && (() => onEdit(section.id, item.id));
            const integrated = item.kind === "link" || item.kind === "social";
            const card = integrated ? <IntegrationCard item={item} onEdit={edit}/> : <StandaloneCard item={item} edit={edit}/>;
            const selectedItem = selected?.section === section.id && selected?.item === item.id;
            const toolbar = onEdit && <ContentActions preview title={item.title || item.kind} onEdit={edit} actions={[
              { label: "Appearance", icon: "palette", run: () => onEdit(section.id, item.id, true) },
            ]}/>;
            const motionKey = "item:" + section.id + ":" + item.id;
            if (section.layout === "accordion" && !(integrated && item.display === "embed")) return <div className="pane-custom-slot" key={item.id} data-motion-key={motionKey} data-card-selected={selectedItem || undefined}><details className="profile-block">
              <summary>{item.title || item.metadata?.title || "Details"}</summary>{card}
            </details>{toolbar}</div>;
            return <div className="profile-integration-slot pane-custom-slot" data-card-size={item.style?.size} data-player={item.kind === "video" || item.display === "embed" || undefined}
              data-motion-key={motionKey} data-card-selected={selectedItem || undefined} key={item.id}>{card}{toolbar}</div>;
          })}
        </SectionTrack>
      </section>;
    })}
  </div>;
}
