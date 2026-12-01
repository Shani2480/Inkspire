// Prints one version's release notes as Markdown (default: the newest), for latest.json, the update files installed
// copies read (docs/release.md, "Updates"). The notes are the app's own (src/lib/release-notes.ts), so the update
// offer says what What's New says.
//   node .github/scripts/release-notes.mjs [version] > notes.md
import { build } from "rolldown"
import path from "node:path"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..")
// release-notes.ts imports package.json and is TypeScript: rolldown (Vite's bundler) makes it a module Node can load.
const out = await build({
  input: path.join(root, "src/lib/release-notes.ts"),
  platform: "node",
  write: false,
  logLevel: "silent",
  output: { format: "esm" },
})
const code = out.output[0].code
const { RELEASES } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`)

const version = (process.argv[2] ?? RELEASES[0].version).replace(/^v/, "")
const release = RELEASES.find((item) => item.version === version)
if (!release) {
  console.error(`No release notes for ${version}`)
  process.exit(1)
}
console.log(
  `## What's new in Inkspire ${release.version}\n\n${release.notes.map((note) => `- **${note.title}.** ${note.text}`).join("\n")}`,
)
