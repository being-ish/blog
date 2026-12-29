import { Resvg } from "@resvg/resvg-js";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "fs";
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
const FONT_WEIGHT = 700;

const baseDir = resolve(import.meta.dirname, "../../..");
const contentDir = join(baseDir, "content");
const outputDir = join(baseDir, "static/og");
const fontPath = join(import.meta.dirname, "../fonts/NotoSansJP-Bold.ttf");

interface Profile {
  name?: string;
}

interface SiteConfig {
  title: string;
  extra?: { profiles?: Record<string, Profile> };
}

interface FrontMatter {
  title?: string;
  taxonomies?: { authors?: string[] };
}

const fontData = readFileSync(fontPath);
const siteConfig = parse(readFileSync(join(baseDir, "zola.toml"), "utf-8")) as unknown as SiteConfig;
const logoDataUri = `data:image/svg+xml;base64,${readFileSync(join(baseDir, "static/logo.svg")).toString("base64")}`;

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

async function main() {
  mkdirSync(outputDir, { recursive: true });

  await generateOgImage(siteConfig.title, "", join(outputDir, `${DEFAULT_IMAGE_NAME}.png`));

  for (const file of globSync(join(contentDir, "**/*.md"))) {
    const slug = basename(file, ".md");
    if (slug === "_index") continue;

    const frontMatter = parseFrontMatter(readFileSync(file, "utf-8"));
    if (!frontMatter?.title) continue;

    await generateOgImage(frontMatter.title, authorNames(frontMatter).join(", "), join(outputDir, `${slug}.png`));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
