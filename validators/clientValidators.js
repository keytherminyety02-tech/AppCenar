const { body } = require("express-validator");

const required = (field, label) =>
  body(field).trim().notEmpty().withMessage(`El campo ${label} es requerido.`);

// Perfil de cliente y delivery (la foto es opcional)
const userProfileRules = [
  required("firstName", "Nombre"),
  required("lastName", "Apellido"),
  required("phone", "Teléfono"),
];

// Direcciones
const addressRules = [
  required("name", "Nombre de la dirección"),
  required("description", "Descripción"),
];

module.exports = { userProfileRules, addressRules };