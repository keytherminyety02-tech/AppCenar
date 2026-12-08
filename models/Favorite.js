const mongoose = require("mongoose");

const favoriteSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    commerce: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Un cliente no puede marcar el mismo comercio como favorito dos veces
favoriteSchema.index({ client: 1, commerce: 1 }, { unique: true });

module.exports = mongoose.model("Favorite", favoriteSchema);