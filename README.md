# personal-website-v2

Personal website for **Minsi Hu** (`minsihu.com`), built with **Astro 5**, **React**, **TypeScript**, **Tailwind CSS v4**, and **MDX**, designed for **Cloudflare Pages**.

## Architecture

- **Navigation**: `Home` · `Work` · `Projects` · `Personal` · `Resume PDF`
- **Projects Collection** (`src/content/projects/*.mdx`): Authored once with Astro content collections, surfaced on `/` & `/work` (`featuredOnWork: true`) and in the full grid at `/projects`.
- **Theme Tokens** (`src/styles/theme.css`): Semantic CSS variables using a **Warm Editorial** light palette and **Quiet Sans** typography (`Outfit`, `Inter`, `JetBrains Mono`).

## Commands

```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```

## Updating Content

- **Bio, links & SEO**: `src/data/profile.ts`
- **Experience, research, teaching & education**: `src/data/career.ts`
- **Projects**: Add/edit `.mdx` files in `src/content/projects/` (animated GIF teasers live in `public/images/`)
- **Resume PDF**: `public/Minsi_Hu_Resume.pdf`
- **Theme tokens**: Edit CSS custom properties in `src/styles/theme.css`

## Cloudflare Pages Deployment

- **Framework preset**: `Astro`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment variable**: `NODE_VERSION=22`
