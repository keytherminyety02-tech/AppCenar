const mongoose = require("mongoose");

// Cada producto dentro del pedido (se guarda una copia de sus datos)
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    commerce: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    delivery: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    // Copia de la dirección de entrega
    address: {
      name: { type: String, required: true },
      description: { type: String, required: true },
    },

    items: { type: [orderItemSchema], required: true },

    subtotal: { type: Number, required: true },
    itbisPercentage: { type: Number, required: true },
    itbisAmount: { type: Number, required: true },
    total: { type: Number, required: true },

    status: {
      type: String,
      enum: ["pending", "in_progress", "completed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);