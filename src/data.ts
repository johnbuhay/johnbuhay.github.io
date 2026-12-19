export const github = "https://github.com/johnbuhay";
export const projects = [
  [
    "Agent Skills",
    "Reusable instructions and scripts for AI coding agents.",
    "Markdown",
    github + "/agent-skills",
  ],
  [
    "Skills Directory",
    "A searchable catalog of agent skills built from GitHub releases.",
    "SvelteKit",
    github + "/skills",
  ],
  [
    "Kubernetes Cluster",
    "A Grafana dashboard for monitoring cluster health and resource usage.",
    "Grafana",
    "https://grafana.com/grafana/dashboards/7249-kubernetes-cluster/",
  ],
  [
    "CoreDNS",
    "A dashboard for tracking DNS traffic and performance in Kubernetes.",
    "Grafana",
    "https://grafana.com/grafana/dashboards/7279-coredns/",
  ],
];
export const posts = Object.entries(
  import.meta.glob("./posts/*.mdx", { eager: true }),
)
  .map(([path, m]: [string, any]) => ({
    ...m.frontmatter,
    slug: path.split("/").pop()!.slice(0, -4),
    module: m,
  }))
  .sort((a, b) => b.date.localeCompare(a.date));
