// Exécuter avec Node 18+ : node migrate-via-api.js
const API_URL = "https://api.pierre-le-developpeur.com/api"; // <-- À adapter (ex: /api)
const JWT_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2ODJlZTJkODlhZGUxZWQ2ODk3N2EyNDciLCJpYXQiOjE3OTcyMzkzODAsImV4cCI6MTc5NzMyNTc4MH0.jWZb8BuqKZ5GT4MwkATuj9nB_oUq8ikgQ_oRhyUn720"; // <-- Ton token Bearer admin

const OLD_BASE_URL = "https://pierre-le-developpeur.com/assets/images/"; // <-- À adapter
const NEW_BASE_URL = "https://api.pierre-le-developpeur.com/images/"; // <-- À adapter

const DRY_RUN = false; // Passe à false pour envoyer réellement les requêtes PUT

// Vérifie que la nouvelle URL répond bien en 200 OK sur ton serveur SFTP
async function checkImageExists(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendPut(endpoint, id, payload, label) {
  const cleanPayload = { ...payload };
  delete cleanPayload._id;
  delete cleanPayload.__v;

  const res = await fetch(`${API_URL}/${endpoint}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${JWT_TOKEN}`,
    },
    body: JSON.stringify(cleanPayload),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error(
      `  [ERREUR PUT ${endpoint}/${id}] (${label}) : ${res.status} - ${err}`,
    );
    return false;
  }
  console.log(`  [PUT OK] ${label}`);
  return true;
}

// 1. TOOLS & SKILLS (champ picture_url)
async function migrateSimpleCollection(endpoint, labelField) {
  console.log(`\n=== ${endpoint.toUpperCase()} ===`);
  const res = await fetch(`${API_URL}/${endpoint}`);
  if (!res.ok) throw new Error(`Échec GET /${endpoint} : ${res.status}`);
  const items = await res.json();

  let updatedCount = 0;

  for (const item of items) {
    const label = item[labelField] || item._id;

    if (!item.picture_url || !item.picture_url.startsWith(OLD_BASE_URL)) {
      console.log(`[SKIP] ${label} -> ${item.picture_url}`);
      continue;
    }

    const newUrl = item.picture_url.replace(OLD_BASE_URL, NEW_BASE_URL);
    const exists = await checkImageExists(newUrl);

    if (!exists) {
      console.error(`[404 MANQUANT] ${label} -> ${newUrl}`);
      continue;
    }

    console.log(`[PRÊT] ${label} : ${newUrl}`);
    if (!DRY_RUN) {
      const ok = await sendPut(
        endpoint,
        item._id,
        { ...item, picture_url: newUrl },
        label,
      );
      if (ok) updatedCount++;
    } else {
      updatedCount++;
    }
  }

  console.log(`Total ${endpoint} traités : ${updatedCount}/${items.length}`);
}

// 2. PROJECTS (tableaux sliders[].picture et details[].picture)
async function migrateProjects() {
  console.log(`\n=== PROJECTS ===`);
  const res = await fetch(`${API_URL}/projects`);
  if (!res.ok) throw new Error(`Échec GET /projects : ${res.status}`);
  const projects = await res.json();

  let updatedProjects = 0;

  for (const project of projects) {
    let modified = false;
    let hasMissingFile = false;

    // Mise à jour des sliders
    const updatedSliders = await Promise.all(
      (project.sliders || []).map(async (slide) => {
        if (slide.picture && slide.picture.startsWith(OLD_BASE_URL)) {
          const newUrl = slide.picture.replace(OLD_BASE_URL, NEW_BASE_URL);
          const exists = await checkImageExists(newUrl);
          if (!exists) {
            console.error(`[404 SLIDER] ${project.french_title} -> ${newUrl}`);
            hasMissingFile = true;
            return slide;
          }
          modified = true;
          return { ...slide, picture: newUrl };
        }
        return slide;
      }),
    );

    // Mise à jour des details
    const updatedDetails = await Promise.all(
      (project.details || []).map(async (detail) => {
        if (detail.picture && detail.picture.startsWith(OLD_BASE_URL)) {
          const newUrl = detail.picture.replace(OLD_BASE_URL, NEW_BASE_URL);
          const exists = await checkImageExists(newUrl);
          if (!exists) {
            console.error(`[404 DETAIL] ${project.french_title} -> ${newUrl}`);
            hasMissingFile = true;
            return detail;
          }
          modified = true;
          return { ...detail, picture: newUrl };
        }
        return detail;
      }),
    );

    if (hasMissingFile) {
      console.warn(
        `[ANNULÉ] Projet "${project.french_title}" ignoré car au moins une image est en 404.`,
      );
      continue;
    }

    if (!modified) {
      console.log(`[SKIP] ${project.french_title}`);
      continue;
    }

    console.log(
      `[PRÊT] Projet "${project.french_title}" (${updatedSliders.length} sliders, ${updatedDetails.length} details)`,
    );

    if (!DRY_RUN) {
      const payload = {
        ...project,
        sliders: updatedSliders,
        details: updatedDetails,
      };
      const ok = await sendPut(
        "projects",
        project._id,
        payload,
        project.french_title,
      );
      if (ok) updatedProjects++;
    } else {
      updatedProjects++;
    }
  }

  console.log(`Total projects traités : ${updatedProjects}/${projects.length}`);
}

async function run() {
  await migrateSimpleCollection("tools", "title");
  await migrateSimpleCollection("skills", "french_title");
  await migrateProjects();
  console.log(
    "\nMigration terminée. Pense à redémarrer l'API pour vider getPortfolioCache() !",
  );
}

run().catch(console.error);
