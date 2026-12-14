const mongoose = require("mongoose");
const Projects = require("../models/projects");
const { getPortfolioCache } = require("../services/portfolioContext");

exports.createProject = (req, res, next) => {
  const project = new Projects({
    ...req.body,
  });

  project
    .save()
    .then(() => res.status(201).json(project))
    .catch((error) => res.status(400).json({ error }));
};

exports.getProject = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(404).json({ error: "Identifiant de projet invalide" });
  }

  getPortfolioCache()
    .then(({ projects }) => {
      const project =
        projects.find((p) => String(p._id) === req.params.id) || null;
      return res.status(200).json(project);
    })
    .catch((error) => res.status(404).json({ error }));
};

exports.putProject = (req, res, next) => {
  Projects.updateOne(
    { _id: req.params.id },
    { ...req.body },
    { runValidators: true },
  )
    .then(() => res.status(200).json({ message: "projet modifié !" }))
    .catch((error) => res.status(400).json({ error }));
};

exports.deleteProject = (req, res, next) => {
  Projects.deleteOne({ _id: req.params.id })
    .then(() => res.status(200).json({ message: "projet supprimé !" }))
    .catch((error) => res.status(400).json({ error }));
};

exports.getProjects = (req, res, next) => {
  getPortfolioCache()
    .then(({ projects }) => res.status(200).json(projects))
    .catch((error) => res.status(400).json({ error }));
};
