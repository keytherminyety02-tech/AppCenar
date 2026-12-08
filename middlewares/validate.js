const fs = require("fs");
const { validationResult } = require("express-validator");

// Borra la imagen subida si el formulario tiene errores (para no dejar basura)
const removeUploadedFile = (req) => {
  if (req.file && req.file.path) {
    fs.unlink(req.file.path, () => {});
  }
};

// Revisa los errores de express-validator
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    return next();
  }

  removeUploadedFile(req);

  // Guardar lo que el usuario escribió (menos las contraseñas) para no perderlo
  const { password, confirmPassword, ...oldInput } = req.body || {};
  req.session.oldInput = oldInput;

  // Mostrar cada mensaje de error una sola vez
  const messages = [...new Set(errors.array().map((error) => error.msg))];
  messages.forEach((message) => req.flash("error", message));

  return res.redirect(req.originalUrl);
};

module.exports = { validate, removeUploadedFile };