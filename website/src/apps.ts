import type { Locale } from "./i18n";

// The apps the site shows on /apps, one entry each. Adding an app to the gallery is one more
// entry here, plus its screenshot in public/apps/<slug>/ (see the tv-ui-deploy skill). An app built
// in this repository (apps/<slug>) also gets an intro page (src/pages/apps/<slug>.astro and its vi
// twin) and is copied into the site at /apps/<slug>/preview/ by astro.config.mjs.
export interface DemoApp {
  /** The folder name: the intro page is /apps/<slug>, the app itself /apps/<slug>/preview/. */
  slug: string;
  /** The app's name, in each language. */
  name: Record<Locale, string>;
  /** One or two sentences on what it is, in each language. */
  description: Record<Locale, string>;
  /** A 16:9 screenshot in public/, as a site path ("/apps/ott/home.jpg"). */
  image: string;
  /** Short labels: the platform, the input, the packages or blocks it shows. */
  tags: string[];
  /** The app's source, outside the site. */
  source: string;
}

export const DEMO_APPS: DemoApp[] = [
  {
    slug: "ott",
    name: { en: "OTT", vi: "OTT" },
    description: {
      en: "A streaming app made from @tv-ui/block screen blocks: profiles, home rails, a title's page with episodes, a player, search and settings.",
      vi: "Một ứng dụng xem phim ghép từ các block màn hình của @tv-ui/block: hồ sơ, các hàng phim ở trang chủ, trang phim với các tập, trình phát, tìm kiếm và cài đặt.",
    },
    image: "/apps/ott/home.jpg",
    tags: ["TV · 1920×1080", "Remote + mouse", "@tv-ui/block", "HeroBanner", "ContentRail", "TitleDetail", "PlayerControls", "SearchPanel"],
    source: "https://github.com/vie-stack/tv-ui/tree/main/apps/ott",
  },
];
