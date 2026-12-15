# appa.ba

Personal website, photography gallery, and blog of **Mubarak Appa Bugis** - live at [appa.ba](https://appa.ba). Built with **Astro** and deployed as a static site on **Cloudflare Pages**.

## Pages

| Route          | File                             | Description                                                   |
| :------------- | :------------------------------- | :------------------------------------------------------------ |
| `/`            | `src/pages/index.astro`          | About, timeline, tools and stack, contact links, and projects |
| `/photos`      | `src/pages/photos.astro`         | Photography gallery with direct split image + EXIF viewer     |
| `/blog`        | `src/pages/blog/index.astro`     | Blog index with loose, aspect-ratio-preserving media previews |
| `/blog/<slug>` | `src/pages/blog/[...slug].astro` | Article reader with progress bar and Giscus comments          |
| `/404`         | `src/pages/404.astro`            | Not found page                                                |

## How It Works

- **Single source of truth (`src/site.ts`)**: Bio, timeline, skills, contact pills, footer links, projects, and Giscus config all live in one typed module.
- **Self-contained blog folders**: Each post lives in `src/content/blog/<slug>/` alongside its images, GIFs, and videos. A small Astro/Satteri integration (`src/integrations/blog-media.mjs`) wraps standalone images in `<figure>`/`<figcaption>` while keeping Sharp optimization, turns standalone video embeds into `<video controls>`, serves co-located media with HTTP Range (`206`) support in dev, and copies static media to `dist/blog/<slug>/` on build. On `/blog`, `src/utils/blog-previews.ts` extracts embeds in document order (reading MP4/MOV dimensions directly from `tkhd` atoms) and `BlogMediaPreviews.astro` dynamically fits as many previews as space allows, with CSS fallbacks when JavaScript is disabled.
- **Zero-flash photo viewer**: Build-time WebP optimization generates grid thumbnails and 2400px viewer images. Hovering or focusing a tile preloads the full image, and `src/scripts/photo-lightbox.ts` keeps the dialog frame hidden until decode finishes so the split image + EXIF view never flashes a low-res placeholder.

## Project Structure

```text
├── .github/workflows/ci.yml      # Formatting, type check, and build CI
├── public/                       # Static assets (favicon, resume.pdf, _headers, robots.txt, manifest)
├── src/
│   ├── assets/
│   │   ├── icons/                # Standalone SVG icons (imported as Astro components)
│   │   ├── photos/               # Photo files (optimized at build time)
│   │   └── projects/             # Project cover images
│   ├── components/
│   │   ├── BlogMediaPreviews.astro # Loose, overlapping blog media preview stack
│   │   ├── Comments.astro          # Giscus comments synced with light/dark theme
│   │   ├── ContactSection.astro    # Contact icon pills (reads SITE.contact)
│   │   ├── Footer.astro            # Footer links (reads SITE.contact)
│   │   ├── Header.astro            # Sticky nav and light/dark theme toggle
│   │   ├── PhotoLightbox.astro     # Direct split image + EXIF dialog
│   │   ├── PixelA.astro            # Geometric pixel "A" monogram
│   │   └── ProjectsSection.astro   # Projects showcase (reads SITE.projects)
│   ├── content/
│   │   ├── blog/<slug>/          # Self-contained blog post folders (index.md + media)
│   │   └── photos/*.json         # Photo EXIF and metadata entries
│   ├── integrations/
│   │   └── blog-media.mjs        # Satteri AST hooks, dev Range middleware, build media copy
│   ├── layouts/BaseLayout.astro  # HTML shell, fonts, theme initializer
│   ├── pages/                    # File-based routes
│   ├── scripts/
│   │   ├── blog-previews.ts      # Responsive ResizeObserver preview fitter
│   │   └── photo-lightbox.ts     # Typed lightbox controller
│   ├── styles/global.css         # Warm paper/dark tokens, typography, prose
│   ├── utils/
│   │   ├── blog-previews.ts      # Build-time Markdown media & MP4 dimension extractor
│   │   ├── format.ts             # Shared date formatting helper
│   │   └── media-paths.mjs       # Shared relative media path/URL helpers (+ .d.ts)
│   ├── content.config.ts         # Astro Content Collections schema
│   └── site.ts                   # Single source of truth for site content
├── .prettierignore
├── astro.config.mjs
├── tsconfig.json
└── wrangler.jsonc
```

## Editing Content

### Bio, Timeline, Stack, Contact & Projects

Edit [`src/site.ts`](src/site.ts). Contact links in both the Contact section and Footer read directly from `SITE.contact`, and project entries read directly from `SITE.projects`.

### Adding a Blog Post

Create a self-contained folder in `src/content/blog/` (for example, `src/content/blog/my-post/`) containing `index.md` along with any images, GIFs, or videos referenced by the post:

```markdown
---
title: 'My New Post'
description: 'One-sentence summary.'
pubDate: 2026-12-19
draft: false
---

Write Markdown here.

![Caption below image](./photo.jpg)

![Caption below GIF](./clip.gif)

![Caption below video](./demo.mp4)
```

- Relative `./filename` media links stay self-contained inside the post folder.
- Alt text on standalone images, GIFs, and videos renders as the centered caption underneath.
- Videos are served at `/blog/<slug>/<filename>` in both dev and production builds (supporting `.mp4`, `.webm`, `.mov`, `.m4v`, and `.ogv`). Use web-compatible H.264/AAC `.mp4` (48 kHz stereo) or `.webm` files under Cloudflare Pages' 25 MiB per-file limit.

### Adding a Photo

1. Place the image file in `src/assets/photos/`.
2. Create a matching JSON file in `src/content/photos/` (for example, `my-shot.json`):

```json
{
  "title": "Frame Title",
  "image": "../../assets/photos/my-shot.jpg",
  "alt": "Accessible description of the photo",
  "date": "2026-12-19T12:00:00Z",
  "tags": [],
  "raw": {
    "camera": "Olympus E-M10",
    "lens": "OLYMPUS M.40-150mm F4.0-5.6 R",
    "focalLength": "150mm",
    "aperture": "f/5.6",
    "shutter": "1/500s",
    "iso": 200,
    "format": "JPEG",
    "dimensions": "4608x3456"
  }
}
```

## Deployment

Deployed to **Cloudflare Pages** as a static build (`./dist`). Keep individual assets under Cloudflare Pages' **25 MiB per-file limit**. Security headers and immutable caching for `/_astro/*` are configured in [`public/_headers`](public/_headers).

## Commands

| Command                | Action                                       |
| :--------------------- | :------------------------------------------- |
| `npm install`          | Install dependencies                         |
| `npm run dev`          | Start dev server at `localhost:4321`         |
| `npm run check`        | Run `astro check` and TypeScript diagnostics |
| `npm run build`        | Build static site into `./dist`              |
| `npm run preview`      | Preview built `./dist` output locally        |
| `npm run format`       | Format codebase with Prettier                |
| `npm run format:check` | Verify formatting                            |

## License

Source code is licensed under the [MIT License](LICENSE). Personal photography, resume, and written posts remain all rights reserved.
