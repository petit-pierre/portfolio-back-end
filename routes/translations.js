const express = require("express");
const translationsCtrl = require("../controllers/translations");
const auth = require("../middleware/auth");
const syncPortfolioCache = require("../middleware/syncPortfolioCache");
const router = express.Router();

router.post("/", auth, syncPortfolioCache, translationsCtrl.createTranslation);

router.get("/:id", translationsCtrl.getTranslation);

router.put("/:id", auth, syncPortfolioCache, translationsCtrl.putTranslation);

router.delete(
  "/:id",
  auth,
  syncPortfolioCache,
  translationsCtrl.deleteTranslation,
);

router.get("/", translationsCtrl.getTranslations);

module.exports = router;
