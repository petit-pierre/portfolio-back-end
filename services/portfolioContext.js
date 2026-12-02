const Project = require("../models/projects");
const Skill = require("../models/skills");
const Tool = require("../models/tools");
// Vérifie le nom exact du fichier dans /models (translations.js ou translation.js)
const Translation = require("../models/translations");

let cachedContext = null;
let loadingPromise = null;

async function buildPortfolioContext() {
  const [projects, skills, tools, translations] = await Promise.all([
    Project.find()
      .select(
        "french_title english_title category date best studie french_resum english_resum french_description english_description tools skills links -_id",
      )
      .lean(),
    Skill.find().select("french_title english_title links -_id").lean(),
    Tool.find().select("title categorie links -_id").lean(),
    Translation.findOne()
      .select("french.cv english.cv recommendation -_id")
      .lean(),
  ]);

  const projectsText = projects
    .map((p) => {
      const stack = [
        ...(p.skills || []).map((s) => s.name),
        ...(p.tools || []).map((t) => t.name),
      ].filter(Boolean);

      const linksStr = (p.links || [])
        .map((l) => `${l.category} : ${l.url}`)
        .join(" | ");

      const badges = [
        p.best ? "Projet phare" : null,
        p.studie ? "Projet de formation" : "Projet client / pro",
      ]
        .filter(Boolean)
        .join(", ");

      return (
        `- ${p.french_title}${p.english_title ? ` / ${p.english_title}` : ""}` +
        ` [${p.category || "Web"} - ${p.date || "N/A"} - ${badges}]` +
        `${stack.length ? ` | Stack : ${stack.join(", ")}` : ""}` +
        `\n  Résumé : ${p.french_resum || p.french_description || ""}` +
        `${
          p.french_description && p.french_description !== p.french_resum
            ? `\n  Détails : ${p.french_description}`
            : ""
        }` +
        `${linksStr ? `\n  Liens : ${linksStr}` : ""}`
      );
    })
    .join("\n");

  const skillsText = skills
    .map(
      (s) =>
        `- ${s.french_title}${
          s.english_title && s.english_title !== s.french_title
            ? ` (${s.english_title})`
            : ""
        }${s.links ? ` : ${s.links}` : ""}`,
    )
    .join("\n");

  const toolsText = tools
    .map(
      (t) =>
        `- ${t.title}${t.categorie ? ` [${t.categorie}]` : ""}${
          t.links ? ` : ${t.links}` : ""
        }`,
    )
    .join("\n");

  const recommendationsText = (translations?.recommendation || [])
    .map(
      (r) =>
        `- ${r.author}${r.link ? ` (${r.link})` : ""} : "${r.contentfr || r.contenteng}"`,
    )
    .join("\n");

  const cvLinks = [
    translations?.french?.cv ? `FR : ${translations.french.cv}` : null,
    translations?.english?.cv ? `EN : ${translations.english.cv}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  return `
=== INFORMATIONS DU PORTFOLIO DE PIERRE AUBRÉE ===

${cvLinks ? `LIENS VERS LE CV :\n${cvLinks}\n` : ""}
PROJETS RÉALISÉS :
${projectsText || "Aucun projet renseigné."}

COMPÉTENCES TECHNIQUES :
${skillsText || "Aucune compétence renseignée."}

OUTILS & ENVIRONNEMENT :
${toolsText || "Aucun outil renseigné."}

RECOMMANDATIONS :
${recommendationsText || "Aucune recommandation renseignée."}
`.trim();
}

async function getPortfolioContext() {
  if (cachedContext !== null) {
    return cachedContext;
  }

  if (!loadingPromise) {
    loadingPromise = buildPortfolioContext()
      .then((text) => {
        cachedContext = text;
        return text;
      })
      .finally(() => {
        loadingPromise = null;
      });
  }

  return loadingPromise;
}

async function refreshPortfolioContext() {
  cachedContext = await buildPortfolioContext();
  return cachedContext;
}

module.exports = {
  getPortfolioContext,
  refreshPortfolioContext,
};
