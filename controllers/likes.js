const mongoose = require("mongoose");
const Likes = require("../models/likes");

exports.createLike = (req, res, next) => {
  const like = new Likes({
    ...req.body,
  });
  like
    .save()
    .then(() => res.status(201).json(like))
    .catch((error) => res.status(400).json({ error }));
};

exports.getLike = (req, res, next) => {
  Likes.findOne({ _id: req.params.id })
    .then((like) => res.status(200).json(like))
    .catch((error) => res.status(404).json({ error }));
};

exports.putLike = (req, res, next) => {
  Likes.findByIdAndUpdate(
    req.params.id,
    { $inc: { likes: 1 } },
    { new: true, runValidators: true },
  )
    .then((updatedLike) => {
      if (!updatedLike) {
        return res.status(404).json({ error: "Like non trouvé !" });
      }
      if (req.io) {
        req.io.emit("receive_message", {
          id: req.params.id,
          likes: updatedLike.likes,
        });
      }
      return res.status(200).json({ message: "Like modifié !", updatedLike });
    })
    .catch((error) => {
      if (!res.headersSent) {
        return res.status(400).json({ error });
      }
    });
};

exports.deleteLike = (req, res, next) => {
  Likes.deleteOne({ _id: req.params.id })
    .then(() => res.status(200).json({ message: "like supprimé !" }))
    .catch((error) => res.status(400).json({ error }));
};

exports.getLikes = (req, res, next) => {
  Likes.find()
    .then((likes) => res.status(200).json(likes))
    .catch((error) => res.status(400).json({ error }));
};
