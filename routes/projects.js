const express = require("express");
const projectsCtrl = require("../controllers/projects");
const auth = require("../middleware/auth");
const syncPortfolioCache = require("../middleware/syncPortfolioCache");
const router = express.Router();

router.post("/", auth, syncPortfolioCache, projectsCtrl.createProject);

router.get("/:id", projectsCtrl.getProject);

router.put("/:id", auth, syncPortfolioCache, projectsCtrl.putProject);

router.delete("/:id", auth, syncPortfolioCache, projectsCtrl.deleteProject);

router.get("/", projectsCtrl.getProjects);

module.exports = router;
