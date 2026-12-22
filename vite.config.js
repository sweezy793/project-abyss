import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { viteSingleFile } from "vite-plugin-singlefile";
const dependencies = [
  "three",
  "lucide",
  "@fontsource/space-grotesk",
  "@fontsource/rajdhani",
  "@fontsource/orbitron",
];
const notices = dependencies
  .map(
    (name) =>
      name + "\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
  )
  .join("\n\n");
export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: "third-party-notices",
      transformIndexHtml(html) {
        return html.replace(
          "</body>",
          () => "<!--\n" + notices.replaceAll("--", "–") + "\n-->\n</body>",
        );
      },
    },
  ],
  build: { target: "es2020" },
});
