import sharp from "sharp";
import { posts } from "../../data";
export function getStaticPaths() {
  return [
    ...["Home", "Projects", "Blog", "About"].map((title) => ({
      title,
      slug: title.toLowerCase(),
    })),
    { title: "Claude Code plugins", slug: "claude" },
    ...posts,
  ].map(({ slug, title }) => ({ params: { slug }, props: { title } }));
}
export async function GET({ props: { title } }: { props: { title: string } }) {
  const png = await sharp({
    create: {
      width: 1200,
      height: 630,
      channels: 3,
      background: "rgb(13,13,15)",
    },
  })
    .composite([
      {
        input: {
          text: {
            text:
              '<span foreground="cyan">JOHN BUHAY   //   SRE</span>\n\n<span foreground="white">' +
              (title === "Home" ? "John Buhay" : title)
                .replaceAll("&", "&amp;")
                .replaceAll("<", "&lt;") +
              "</span>",
            font: "Sans Bold 54",
            width: 1000,
            rgba: true,
          },
        },
        left: 90,
        top: 170,
      },
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
