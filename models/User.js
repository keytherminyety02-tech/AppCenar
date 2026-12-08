const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    // ----- Datos comunes de todos los roles -----
    userName: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, trim: true },
    role: {
      type: String,
      enum: ["client", "delivery", "commerce", "admin"],
      required: true,
    },
    isActive: { type: Boolean, default: false },

    // ----- Cliente, delivery y admin -----
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    profileImage: { type: String },

    // ----- Solo admin -----
    cedula: { type: String, trim: true },

    // ----- Solo delivery -----
    isAvailable: { type: Boolean, default: true },

    // ----- Solo comercio -----
    commerceName: { type: String, trim: true },
    logo: { type: String },
    openingTime: { type: String },
    closingTime: { type: String },
    commerceType: { type: mongoose.Schema.Types.ObjectId, ref: "CommerceType" },

    // ----- Tokens de activación y de recuperar contraseña -----
    activationToken: { type: String },
    resetToken: { type: String },
    resetTokenExpires: { type: Date },
  },
  { timestamps: true }
);

// Encriptar la contraseña antes de guardar (solo si cambió)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Comparar la contraseña escrita en el login con la guardada
userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("User", userSchema);