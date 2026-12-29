import { Resvg } from "@resvg/resvg-js";
import { existsSync, globSync, mkdirSync, readFileSync, statSync, writeFileSync } from "fs";
import { basename, join, resolve } from "path";
import satori from "satori";
import { parse } from "smol-toml";

const WIDTH = 1200;
const HEIGHT = 630;
const BRAND_COLOR = "#e0672d";
const TEXT_COLOR = "#18181b";
const MUTED_TEXT_COLOR = "#52525b";
const BACKGROUND_COLOR = "#fafafa";
const DEFAULT_IMAGE_NAME = "default";
const ZOLA_SECTION_FILE_SLUG = "_index";
const FONT_WEIGHT = 700;

const baseDir = resolve(import.meta.dirname, "../../..");
const contentDir = join(baseDir, "content");
const outputDir = join(baseDir, "static/og");
const fontPath = join(import.meta.dirname, "../fonts/NotoSansJP-Bold.ttf");
const siteConfigPath = join(baseDir, "zola.toml");
const logoPath = join(baseDir, "static/logo.svg");
// satori と resvg のバージョンが変わると描画が変わりうる
const lockfilePath = join(baseDir, "pnpm-lock.yaml");
const SOURCE_PATHS_OF_EVERY_IMAGE = [siteConfigPath, logoPath, fontPath, lockfilePath, import.meta.filename];

interface Profile {
  name?: string;
}

interface SiteConfig {
  title: string;
  extra?: { profiles?: Record<string, Profile> };
}

interface OgImage {
  headline: string;
  byline: string;
  outputPath: string;
  sourcePaths: string[];
}

interface FrontMatter {
  title?: string;
  taxonomies?: { authors?: string[] };
}

const fontData = readFileSync(fontPath);
const siteConfig = parse(readFileSync(siteConfigPath, "utf-8")) as unknown as SiteConfig;
const logoDataUri = `data:image/svg+xml;base64,${readFileSync(logoPath).toString("base64")}`;

function parseFrontMatter(content: string): FrontMatter | null {
  const match = content.match(/^\+\+\+\s*\n([\s\S]*?)\n\+\+\+/);
  return match ? (parse(match[1]) as FrontMatter) : null;
}

function authorNames(frontMatter: FrontMatter): string[] {
  const profiles = siteConfig.extra?.profiles ?? {};
  return (frontMatter.taxonomies?.authors ?? []).map((key) => profiles[key]?.name ?? key);
}

function text(children: string, style: Record<string, unknown>) {
  return { type: "div", props: { style: { display: "flex", fontWeight: FONT_WEIGHT, ...style }, children } };
}

function isUpToDate(outputPath: string, sourcePaths: string[]): boolean {
  if (!existsSync(outputPath)) return false;
  const outputModifiedAt = statSync(outputPath).mtimeMs;
  // 同じ時刻に入力が変わった場合を取りこぼさないよう、時刻が同じなら作り直す
  return sourcePaths.every((sourcePath) => statSync(sourcePath).mtimeMs < outputModifiedAt);
}

async function generateOgImage(headline: string, byline: string, outputPath: string) {
  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BACKGROUND_COLOR,
          borderTop: `16px solid ${BRAND_COLOR}`,
          padding: "48px 64px",
        },
        children: [
          text(headline, {
            flex: 1,
            alignItems: "center",
            fontSize: "56px",
            color: TEXT_COLOR,
            lineHeight: 1.4,
            wordBreak: "break-word",
          }),
          {
            type: "div",
            props: {
              style: { display: "flex", alignItems: "center", width: "100%" },
              children: [
                { type: "img", props: { src: logoDataUri, width: 72, height: 72 } },
                text(siteConfig.title, { fontSize: "28px", color: MUTED_TEXT_COLOR, marginLeft: "12px" }),
                text(byline, { fontSize: "28px", color: TEXT_COLOR, marginLeft: "auto" }),
              ],
            },
          },
        ],
      },
    },
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [{ name: "Noto Sans JP", data: fontData, weight: FONT_WEIGHT, style: "normal" }],
    }
  );

  const png = new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
  writeFileSync(outputPath, png);
  console.log(`Generated: ${outputPath}`);
}

function listOgImages(): OgImage[] {
  const images: OgImage[] = [
    {
      headline: siteConfig.title,
      byline: "",
      outputPath: join(outputDir, `${DEFAULT_IMAGE_NAME}.png`),
      sourcePaths: SOURCE_PATHS_OF_EVERY_IMAGE,
    },
  ];

  for (const contentPath of globSync(join(contentDir, "**/*.md"))) {
    const slug = basename(contentPath, ".md");
    if (slug === ZOLA_SECTION_FILE_SLUG) continue;

    const frontMatter = parseFrontMatter(readFileSync(contentPath, "utf-8"));
    if (!frontMatter?.title) continue;

    images.push({
      headline: frontMatter.title,
      byline: authorNames(frontMatter).join(", "),
      outputPath: join(outputDir, `${slug}.png`),
      sourcePaths: [contentPath, ...SOURCE_PATHS_OF_EVERY_IMAGE],
    });
  }
  return images;
}

async function main() {
  mkdirSync(outputDir, { recursive: true });

  const images = listOgImages();
  let generatedCount = 0;
  for (const image of images) {
    if (isUpToDate(image.outputPath, image.sourcePaths)) continue;
    await generateOgImage(image.headline, image.byline, image.outputPath);
    generatedCount++;
  }
  console.log(`Generated ${generatedCount} image(s), ${images.length - generatedCount} up to date`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
