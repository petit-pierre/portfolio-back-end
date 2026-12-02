const express = require("express");
const toolsCtrl = require("../controllers/tools");
const auth = require("../middleware/auth");
const syncPortfolioCache = require("../middleware/syncPortfolioCache");
const router = express.Router();

router.post("/", auth, syncPortfolioCache, toolsCtrl.createTool);

//router.get("/:id", projecttoolsCtrl.getProjectTool);

router.put("/:id", auth, syncPortfolioCache, toolsCtrl.putTool);

router.delete("/:id", auth, syncPortfolioCache, toolsCtrl.deleteTool);

router.get("/", toolsCtrl.getTools);

module.exports = router;
