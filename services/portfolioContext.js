const Project = require("../models/projects");
const Skill = require("../models/skills");
const Tool = require("../models/tools");
const Translation = require("../models/translations");
const Slide = require("../models/sliders");

let cache = null;
let loadingPromise = null;

function formatChatbotContext({ projects, skills, tools, translations }) {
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

  const mainTranslation = translations[0];
  const recommendationsText = (mainTranslation?.recommendation || [])
    .map(
      (r) =>
        `- ${r.author}${r.link ? ` (${r.link})` : ""} : "${r.contentfr || r.contenteng}"`,
    )
    .join("\n");

  const cvLinks = [
    mainTranslation?.french?.cv ? `FR : ${mainTranslation.french.cv}` : null,
    mainTranslation?.english?.cv ? `EN : ${mainTranslation.english.cv}` : null,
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

async function loadAllData() {
  const [projects, skills, tools, translations, sliders] = await Promise.all([
    Project.find().lean(),
    Skill.find().lean(),
    Tool.find().lean(),
    Translation.find().lean(),
    Slide.find().lean(),
  ]);

  const chatbotContext = formatChatbotContext({
    projects,
    skills,
    tools,
    translations,
  });

  return {
    projects,
    skills,
    tools,
    translations,
    sliders,
    chatbotContext,
  };
}

async function getPortfolioCache() {
  if (cache !== null) {
    return cache;
  }

  if (!loadingPromise) {
    loadingPromise = loadAllData()
      .then((data) => {
        cache = data;
        return data;
      })
      .finally(() => {
        loadingPromise = null;
      });
  }

  return loadingPromise;
}

// Helper dédié au chatbot
async function getPortfolioContext() {
  const data = await getPortfolioCache();
  return data.chatbotContext;
}

// Rafraîchit toutes les collections + le contexte chatbot en une passe
async function refreshPortfolioCache() {
  cache = await loadAllData();
  return cache;
}

module.exports = {
  getPortfolioCache,
  getPortfolioContext,
  refreshPortfolioCache,
};
