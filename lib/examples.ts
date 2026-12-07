import type { Pane } from "./pane";

export const examples: Pane[] = [
  {
    name: "Mika Tan", slug: "mika", role: "Artist", theme: "paper", layout: "cover",
    bio: "Illustrator making little worlds in big colors.",
    avatar: "/images/mika.webp", cover: "/images/mika-cover.webp",
    links: [
      { id: "work", title: "View my portfolio", url: "https://www.behance.net/galleries/illustration" },
      { id: "commissions", title: "Book a commission", url: "https://www.behance.net/hire/illustrators" },
      { id: "shop", title: "Shop my prints", url: "https://www.etsy.com/market/illustration_prints" },
    ],
  },
  {
    name: "Jules Carter", slug: "jules", role: "Gamer", theme: "arcade", layout: "classic",
    bio: "Cozy games, chaotic runs, and good company.",
    avatar: "/images/jules.webp", cover: "",
    links: [
      { id: "twitch", title: "Watch me on Twitch", url: "https://www.twitch.tv/" },
      { id: "youtube", title: "Catch my highlights", url: "https://www.youtube.com/gaming" },
      { id: "discord", title: "Join the Discord", url: "https://discord.com/" },
    ],
  },
  {
    name: "Dev Shah", slug: "dev", role: "Developer", theme: "slate", layout: "grid",
    bio: "Building small tools for everyday problems.",
    avatar: "/images/dev.webp", cover: "",
    links: [
      { id: "github", title: "GitHub", url: "https://github.com/" },
      { id: "projects", title: "Projects", url: "https://github.com/explore" },
      { id: "notes", title: "Dev notes", url: "https://dev.to/" },
      { id: "contact", title: "Get in touch", url: "https://www.linkedin.com/" },
    ],
  },
];
