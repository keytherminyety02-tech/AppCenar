const { body } = require("express-validator");
const mongoose = require("mongoose");
const User = require("../models/User");
const Category = require("../models/Category");

const required = (field, label) =>
  body(field).trim().notEmpty().withMessage(`El campo ${label} es requerido.`);

// ---------------- Perfil del comercio ----------------

const profileRules = [
  body("email")
    .trim()
    .notEmpty().withMessage("El campo Correo es requerido.")
    .bail()
    .isEmail().withMessage("El correo no tiene un formato válido.")
    .bail()
    .custom(async (value, { req }) => {
      const exists = await User.exists({
        email: value.toLowerCase(),
        _id: { $ne: req.session.user.id },
      });
      if (exists) throw new Error("Ese correo ya está registrado por otro usuario.");
      return true;
    }),
  required("phone", "Teléfono"),
  required("openingTime", "Hora de apertura"),
  required("closingTime", "Hora de cierre"),
];

// ---------------- Categorías ----------------

const categoryRules = [
  required("name", "Nombre"),
  required("description", "Descripción"),
];

// ---------------- Productos ----------------

const productBaseRules = [
  required("name", "Nombre"),
  required("description", "Descripción"),
  body("price")
    .trim()
    .notEmpty().withMessage("El campo Precio es requerido.")
    .bail()
    .isFloat({ gt: 0 }).withMessage("El precio debe ser un número mayor que 0."),
  body("category")
    .notEmpty().withMessage("Debe seleccionar una categoría.")
    .bail()
    .custom(async (value, { req }) => {
      if (!mongoose.Types.ObjectId.isValid(value)) throw new Error("La categoría no es válida.");
      const exists = await Category.exists({ _id: value, commerce: req.session.user.id });
      if (!exists) throw new Error("La categoría seleccionada no es válida.");
      return true;
    }),
];

const productCreateRules = [
  ...productBaseRules,
  body("_image").custom((value, { req }) => {
    if (!req.file) throw new Error("El campo Foto del producto es requerido.");
    return true;
  }),
];

const productEditRules = [...productBaseRules];

module.exports = { profileRules, categoryRules, productCreateRules, productEditRules };