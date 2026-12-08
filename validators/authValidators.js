const { body } = require("express-validator");
const mongoose = require("mongoose");
const User = require("../models/User");
const CommerceType = require("../models/CommerceType");

// Campo de texto requerido
const required = (field, label) =>
  body(field).trim().notEmpty().withMessage(`El campo ${label} es requerido.`);

// Contraseña y confirmar contraseña
const passwordRules = [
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

// Nombre de usuario único
const uniqueUserName = body("userName")
  .trim()
  .notEmpty().withMessage("El campo Nombre de usuario es requerido.")
  .bail()
  .custom(async (value) => {
    const exists = await User.exists({ userName: value });
    if (exists) throw new Error("Ese nombre de usuario ya está en uso.");
    return true;
  });

// Correo único
const uniqueEmail = body("email")
  .trim()
  .notEmpty().withMessage("El campo Correo es requerido.")
  .bail()
  .isEmail().withMessage("El correo no tiene un formato válido.")
  .bail()
  .custom(async (value) => {
    const exists = await User.exists({ email: value.toLowerCase() });
    if (exists) throw new Error("Ese correo ya está registrado.");
    return true;
  });

// Imagen requerida (viene de Multer en req.file)
const imageRequired = (label) =>
  body("_image").custom((value, { req }) => {
    if (!req.file) throw new Error(`El campo ${label} es requerido.`);
    return true;
  });

// ----------------- Reglas de cada formulario -----------------

const loginRules = [
  required("userNameOrEmail", "Usuario o correo"),
  body("password").notEmpty().withMessage("El campo Contraseña es requerido."),
];

const registerUserRules = [
  required("firstName", "Nombre"),
  required("lastName", "Apellido"),
  required("phone", "Teléfono"),
  uniqueEmail,
  uniqueUserName,
  body("role")
    .isIn(["client", "delivery"])
    .withMessage("Debe seleccionar si se registra como Cliente o Delivery."),
  imageRequired("Foto de perfil"),
  ...passwordRules,
];

const registerCommerceRules = [
  required("commerceName", "Nombre del comercio"),
  required("phone", "Teléfono"),
  uniqueEmail,
  uniqueUserName,
  required("openingTime", "Hora de apertura"),
  required("closingTime", "Hora de cierre"),
  body("commerceType")
    .notEmpty().withMessage("Debe seleccionar un tipo de comercio.")
    .bail()
    .custom(async (value) => {
      if (!mongoose.Types.ObjectId.isValid(value)) throw new Error("El tipo de comercio no es válido.");
      const exists = await CommerceType.exists({ _id: value });
      if (!exists) throw new Error("El tipo de comercio seleccionado no existe.");
      return true;
    }),
  imageRequired("Logo del comercio"),
  ...passwordRules,
];

const forgotPasswordRules = [required("userNameOrEmail", "Usuario o correo")];

const resetPasswordRules = [...passwordRules];

module.exports = {
  loginRules,
  registerUserRules,
  registerCommerceRules,
  forgotPasswordRules,
  resetPasswordRules,
};