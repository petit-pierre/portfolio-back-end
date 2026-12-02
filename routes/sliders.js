const express = require("express");
const slidersCtrl = require("../controllers/sliders");
const auth = require("../middleware/auth");
const syncPortfolioCache = require("../middleware/syncPortfolioCache");
const router = express.Router();

router.post("/", auth, syncPortfolioCache, slidersCtrl.createSlide);

router.get("/:id", slidersCtrl.getSlide);

//router.put("/:id", auth, projectsCtrl.putSlide);

router.delete("/:id", auth, syncPortfolioCache, slidersCtrl.deleteSlide);

router.get("/", slidersCtrl.getSliders);

module.exports = router;
