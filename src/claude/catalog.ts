// Reads the plugin catalog from johnbuhay/agent-skills at view time, so the
// page follows the repository without being rebuilt.
import { parse } from "yaml";

const repo = "johnbuhay/agent-skills";
const raw = `https://raw.githubusercontent.com/${repo}/main/`;
const blob = `https://github.com/${repo}/blob/main/`;
// raw.githubusercontent.com cannot list directories, so one API call does.
const tree = `https://api.github.com/repos/${repo}/git/trees/main?recursive=1`;

export type Kind = "plugin" | "agent" | "skill";

export interface Item {
  kind: Kind;
  name: string;
  description: string;
  /** Short facts shown under the description. */
  meta: string[];
  /** Categories of the plugin the item belongs to. */
  categories: string[];
  url: string;
  install?: string;
}

export interface Catalog {
  marketplace: string;
  addCommand: string;
  items: Item[];
  /** Set when only part of the catalog could be loaded. */
  warning?: string;
}

interface Marketplace {
  name: string;
  plugins: { name: string; source: unknown; description?: string; category?: string }[];
}

interface Manifest {
  description?: string;
  version?: string;
  keywords?: string[];
  author?: { name?: string };
}

async function get(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response;
}

function frontmatter(text: string): Record<string, unknown> {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  const data = block ? parse(block) : null;
  return data && typeof data === "object" ? data : {};
}

async function listFiles(): Promise<string[]> {
  const key = "claude-catalog-tree";
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) return JSON.parse(cached);
  } catch {}
  const body = await (await get(tree)).json();
  const paths: string[] = body.tree.map((entry: { path: string }) => entry.path);
  try {
    sessionStorage.setItem(key, JSON.stringify(paths));
  } catch {}
  return paths;
}

/** Reads one SKILL.md or agent file. */
async function component(
  path: string,
  kind: "agent" | "skill",
  plugin: string,
  marketplace: string,
): Promise<Item> {
  const data = frontmatter(await (await get(raw + path)).text());
  const fallback = path.split("/").at(kind === "skill" ? -2 : -1)!.replace(/\.md$/, "");
  const preloads = Array.isArray(data.skills) ? data.skills.map(String) : [];
  return {
    kind,
    name: String(data.name ?? fallback),
    description: String(data.description ?? "").trim(),
    meta: [
      kind === "agent" ? "Agent" : "Skill",
      `In ${plugin}`,
      ...(preloads.length ? [`Preloads ${preloads.join(", ")}`] : []),
    ],
    categories: [],
    url: blob + path,
    install: `/plugin install ${plugin}@${marketplace}`,
  };
}

export async function loadCatalog(): Promise<Catalog> {
  const market: Marketplace = await (await get(raw + ".claude-plugin/marketplace.json")).json();
  let warning: string | undefined;
  let files: string[] = [];
  try {
    files = await listFiles();
  } catch {
    warning = "Agents and skills could not be listed (GitHub may be rate limiting). Try again later.";
  }

  // Only what a marketplace entry leads to is listed: [path, kind, plugin].
  const found: [string, "agent" | "skill", string][] = [];
  const scan = (root: string, plugin: string) => {
    for (const path of files) {
      if (!path.startsWith(root)) continue;
      const rest = path.slice(root.length);
      if (/^skills\/[^/]+\/SKILL\.md$/.test(rest)) found.push([path, "skill", plugin]);
      else if (/^agents\/[^/]+\.md$/.test(rest)) found.push([path, "agent", plugin]);
    }
  };

  const plugins = await Promise.all(
    market.plugins.map(async (entry): Promise<Item> => {
      // Only plugins kept in this repository can be read; others are listed as is.
      const local =
        typeof entry.source === "string" && entry.source.startsWith("./")
          ? entry.source.slice(2).replace(/\/?$/, "/")
          : undefined;
      let manifest: Manifest = {};
      if (local) {
        scan(local, entry.name);
        try {
          manifest = await (await get(raw + local + ".claude-plugin/plugin.json")).json();
        } catch {
          warning ??= "Some plugin details could not be loaded.";
        }
      }
      const count = (kind: string) => found.filter((f) => f[1] === kind && f[2] === entry.name).length;
      const plural = (n: number, word: string) => (n ? [`${n} ${word}${n > 1 ? "s" : ""}`] : []);
      // A marketplace category wins; until one is set, the keywords stand in.
      const categories = entry.category ? [entry.category] : (manifest.keywords ?? []);
      return {
        kind: "plugin",
        categories,
        name: entry.name,
        description: manifest.description ?? entry.description ?? "",
        meta: [
          "Plugin",
          ...plural(count("agent"), "agent"),
          ...plural(count("skill"), "skill"),
          ...(manifest.version ? [`v${manifest.version}`] : []),
          ...(manifest.author?.name ? [`By ${manifest.author.name}`] : []),
        ],
        url: local ? blob + local : `https://github.com/${repo}`,
        install: `/plugin install ${entry.name}@${market.name}`,
      };
    }),
  );

  const categoriesOf = new Map(plugins.map((p) => [p.name, p.categories]));
  const components = await Promise.allSettled(
    found.map(async ([path, kind, plugin]) => ({
      ...(await component(path, kind, plugin, market.name)),
      categories: categoriesOf.get(plugin) ?? [],
    })),
  );
  if (components.some((c) => c.status === "rejected")) {
    warning ??= "Some agents or skills could not be loaded.";
  }

  return {
    marketplace: market.name,
    addCommand: `/plugin marketplace add ${repo}`,
    items: [
      ...plugins,
      ...components.flatMap((c) => (c.status === "fulfilled" ? [c.value] : [])),
    ],
    warning,
  };
}
