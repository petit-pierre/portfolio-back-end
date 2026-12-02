const { refreshPortfolioContext } = require("../services/portfolioContext");

function syncPortfolioCache(req, res, next) {
  res.on("finish", () => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      refreshPortfolioContext().catch((err) => {
        console.error(
          "Erreur lors du rafraîchissement du cache portfolio :",
          err,
        );
      });
    }
  });

  next();
}

module.exports = syncPortfolioCache;
