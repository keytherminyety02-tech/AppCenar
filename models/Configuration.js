const mongoose = require("mongoose");

const configurationSchema = new mongoose.Schema(
  {
    itbis: { type: Number, required: true, default: 18, min: 0, max: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Configuration", configurationSchema);