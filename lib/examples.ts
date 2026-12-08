import { newSection, type Pane, type PaneItem, type PaneSection } from "./pane";

function resource(id: string, title: string, url: string, display: PaneItem["display"] = "compact"): PaneItem {
  return { id, title, url, display, kind: "link", body: "", image: "", hidden: false };
}

function collection(id: string, title: string, layout: PaneSection["layout"], items: PaneItem[]): PaneSection {
  return { ...newSection(id), title, layout, items };
}

// These are Pane-built examples linking to the organizations’ own public resources.
// Keep the original example slugs so existing links and database reservations still work.
export const examples: Pane[] = [
  {
    name: "Blender Studio", slug: "mika", role: "Artist", theme: "paper", layout: "classic",
    bio: "Open films, production notes, and tools for making animation.",
    avatar: "", cover: "", links: [],
    sections: [
      collection("films", "Open films", "featured", [
        resource("spring", "Spring · Blender Open Movie", "https://www.youtube.com/watch?v=WhWc3b3KhnY", "featured"),
        resource("film-library", "Explore the film library", "https://studio.blender.org/films/"),
      ]),
      collection("tools", "Make something", "list", [
        resource("download", "Download Blender", "https://www.blender.org/download/"),
        resource("projects", "Blender Projects", "https://projects.blender.org/"),
      ]),
    ],
  },
  {
    name: "NASA", slug: "jules", role: "Content Creator", theme: "cosmic", layout: "classic", headerLayout: "banner",
    bio: "Live mission coverage and photographs from space. Blue Marble photo by NASA Johnson Space Center.",
    avatar: "", cover: "/images/nasa-blue-marble.jpg", links: [],
    sections: [
      collection("watch", "Watch and explore", "list", [
        resource("nasa-live", "NASA Live", "https://www.nasa.gov/live/"),
        resource("nasa-media", "Image and Video Library", "https://www.nasa.gov/stem-content/nasa-image-and-video-library/"),
        resource("blue-marble", "The Blue Marble photograph", "https://science.nasa.gov/resource/the-blue-marble/"),
      ]),
    ],
  },
  {
    name: "freeCodeCamp", slug: "dev", role: "Developer", theme: "slate", layout: "classic",
    bio: "Free coding courses, certifications, and an open source curriculum.",
    avatar: "", cover: "", links: [],
    sections: [
      collection("learning", "Start learning", "grid", [
        resource("curriculum", "Browse courses", "https://www.freecodecamp.org/catalog"),
        resource("repo", "Curriculum on GitHub", "https://github.com/freeCodeCamp/freeCodeCamp"),
      ]),
      collection("courses", "Watch a course", "featured", [
        resource("git", "Learn Git for Beginners", "https://www.youtube.com/watch?v=zTjRZNkhiEU", "featured"),
      ]),
    ],
  },
];
