const express = require("express");
const skillsCtrl = require("../controllers/skills");
const auth = require("../middleware/auth");
const syncPortfolioCache = require("../middleware/syncPortfolioCache");
const router = express.Router();

router.post("/", auth, syncPortfolioCache, skillsCtrl.createSkill);

//router.get("/:id", projectskillsCtrl.getProjectSkill);

router.put("/:id", auth, syncPortfolioCache, skillsCtrl.putSkill);

router.delete("/:id", auth, syncPortfolioCache, skillsCtrl.deleteSkill);

router.get("/", skillsCtrl.getSkills);

module.exports = router;
