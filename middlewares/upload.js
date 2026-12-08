const upload = require("../config/multer");

// Sube una sola imagen y, si hay error (tipo o tamaño), avisa al usuario
const uploadSingle = (fieldName) => (req, res, next) => {
  upload.single(fieldName)(req, res, (error) => {
    if (error) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "La imagen no puede pesar más de 5 MB."
          : error.message;

      req.flash("error", message);
      return res.redirect(req.originalUrl);
    }
    next();
  });
};

module.exports = { uploadSingle };