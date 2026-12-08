const { body } = require("express-validator");
const User = require("../models/User");

const required = (field, label) =>
  body(field).trim().notEmpty().withMessage(`El campo ${label} es requerido.`);

// Usuario único (en edición ignora al propio usuario)
const uniqueUserName = body("userName")
  .trim()
  .notEmpty().withMessage("El campo Usuario es requerido.")
  .bail()
  .custom(async (value, { req }) => {
    const filter = { userName: value };
    if (req.params.id) filter._id = { $ne: req.params.id };
    if (await User.exists(filter)) throw new Error("Ese nombre de usuario ya está en uso.");
    return true;
  });

// Correo único (en edición ignora al propio usuario)
const uniqueEmail = body("email")
  .trim()
  .notEmpty().withMessage("El campo Correo es requerido.")
  .bail()
  .isEmail().withMessage("El correo no tiene un formato válido.")
  .bail()
  .custom(async (value, { req }) => {
    const filter = { email: value.toLowerCase() };
    if (req.params.id) filter._id = { $ne: req.params.id };
    if (await User.exists(filter)) throw new Error("Ese correo ya está registrado.");
    return true;
  });

const imageRequired = (label) =>
  body("_image").custom((value, { req }) => {
    if (!req.file) throw new Error(`El campo ${label} es requerido.`);
    return true;
  });

// ---------------- Administradores ----------------

const adminCreateRules = [
  required("firstName", "Nombre"),
  required("lastName", "Apellido"),
  required("cedula", "Cédula"),
  uniqueEmail,
  uniqueUserName,
  body("password")
    .notEmpty().withMessage("El campo Contraseña es requerido.")
    .bail()
    .isLength({ min: 6 }).withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword")
    .notEmpty().withMessage("El campo Confirmar contraseña es requerido.")
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage("Las contraseñas no coinciden."),
];

// En edición la contraseña es opcional; si se escribe, debe confirmarse
const adminEditRules = [
  required("firstName", "Nombre"),
  required("lastName", "Apellido"),
  required("cedula", "Cédula"),
  uniqueEmail,
  uniqueUserName,
  body("password")
    .optional({ values: "falsy" })
    .isLength({ min: 6 }).withMessage("La contraseña debe tener al menos 6 caracteres."),
  body("confirmPassword").custom((value, { req }) => {
    if (req.body.password && value !== req.body.password) {
      throw new Error("Las contraseñas no coinciden.");
    }
    return true;
  }),
];

// ---------------- Configuración ----------------

const configurationRules = [
  body("itbis")
    .trim()
    .notEmpty().withMessage("El campo ITBIS es requerido.")
    .bail()
    .isFloat({ min: 0, max: 100 }).withMessage("El ITBIS debe ser un número entre 0 y 100."),
];

// ---------------- Tipos de comercio ----------------

const commerceTypeCreateRules = [
  required("name", "Nombre"),
  required("description", "Descripción"),
  imageRequired("Ícono"),
];

const commerceTypeEditRules = [
  required("name", "Nombre"),
  required("description", "Descripción"),
];

module.exports = {
  adminCreateRules,
  adminEditRules,
  configurationRules,
  commerceTypeCreateRules,
  commerceTypeEditRules,
};