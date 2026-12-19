import current from "../resume/resume.json";
import earlier from "../resume/buhay_john_resume.json";
import history from "../resume/resume.yml?raw";
import { parse } from "yaml";

const training: { school: string; year: string | number; topic?: string }[] =
  parse(history).education;
const courses = training.filter(
  (entry) => entry.school === "Learning Tree" || entry.school === "CodeSchool",
);
const degree = current.education.find((e) =>
  e.institution.startsWith("Fordham"),
)!;
const java = current.education.find((e) =>
  e.institution.startsWith("New York"),
)!;
export const development = [
  ["2017–2019", "KubeCon + CloudNativeCon", "North America"],
  ["2018", "GopherCon", "Denver"],
  ["2016", "AnsibleFest", "New York City"],
  ...courses.map((c) => [
    String(c.year).slice(0, 4),
    c.school,
    c.topic?.replace("Certificate in ", "") || "Online coursework",
  ]),
  [java.endDate, java.institution.split(",")[0], java.area],
  [
    degree.startDate + "–" + degree.endDate,
    degree.institution.split(",")[0],
    degree.studyType + " in " + degree.area,
  ],
];

const summaries: Record<string, string> = {
  "WeWork-2016":
    "I used Terraform and Ansible to maintain five Kubernetes clusters and helped teams move applications from Heroku and AWS onto the shared platform.",
  "WeightWatchers International-2014":
    "I helped move a monolith with two releases a year to independently deployed services. Our five-person team managed six Kubernetes clusters across cloud providers and data centers.",
  "WeightWatchers International-2014-03":
    "I automated HTML generation with Node.js for franchise marketing sites, saving hours of manual work each week.",
  "WeightWatchers International-2011":
    "I coordinated accessibility work, shipped production fixes and helped replace the e-commerce platform serving 1.5 million US subscribers.",
  "WeightWatchers International-2007":
    "I coordinated product releases and marketing campaigns across the US and ten international sites, including three multilingual sites.",
};
function date(value: string) {
  return value.length === 4
    ? value
    : new Date(value.slice(0, 7) + "-01").toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
}
// The published résumé separates two roles combined in the newer JSON.
export const experience = current.work.flatMap((job) => {
  const [title, team] = job.position.split(" / ");
  const company = job.company;
  if (company === "WeWork" && job.startDate === "2018")
    return [
      {
        company,
        title,
        team,
        dates: "2019–Present",
        summary:
          "I led the migration of developer tools and applications to Amazon EKS. With self-service templates that included security and compliance checks, developers could launch an app in minutes instead of days.",
      },
      {
        company,
        title: "Site Reliability Engineer",
        team: "Service Infrastructure",
        dates: job.startDate + "–2019",
        summary:
          "I built a self-service platform for software and data teams. I also interviewed 50 candidates as our team grew to 40 people across New York, Tel Aviv and San Francisco.",
      },
    ];
  // Use the older file's month precision where the start years and teams agree.
  const prior = earlier.work.find(
    (w) =>
      company.startsWith("WeightWatchers") &&
      w.startDate.startsWith(job.startDate) &&
      team.startsWith(w.position.split(" / ")[1]),
  );
  const end = job.endDate;
  const until = end && prior?.endDate?.startsWith(end) ? prior.endDate : end;
  return [
    {
      company,
      title,
      team,
      dates:
        date(prior?.startDate ?? job.startDate) +
        "–" +
        (until ? date(until) : "Present"),
      summary: summaries[company + "-" + job.startDate] || job.summary,
    },
  ];
});
export const { location, email } = current.basics;
