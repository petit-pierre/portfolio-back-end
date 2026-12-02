const express = require("express");
const auth = require("../middleware/auth");
const { refreshPortfolioCache } = require("../services/portfolioContext");

const router = express.Router();

router.post("/refresh", auth, async (req, res) => {
  try {
    const data = await refreshPortfolioCache();

    return res.status(200).json({
      message: "Cache du portfolio rafraîchi avec succès !",
      counts: {
        projects: data.projects.length,
        skills: data.skills.length,
        tools: data.tools.length,
        translations: data.translations.length,
        sliders: data.sliders.length,
      },
      refreshedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Erreur lors du rafraîchissement manuel du cache :", error);
    return res.status(500).json({ error: "Impossible de rafraîchir le cache" });
  }
});

module.exports = router;
