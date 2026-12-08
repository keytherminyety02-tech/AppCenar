const fs = require("fs");
const path = require("path");

// Borra una imagen de public/uploads a partir de su ruta guardada (/uploads/archivo.jpg)
const deleteFile = (relativePath) => {
  if (!relativePath || !relativePath.startsWith("/uploads/")) return;
  const fullPath = path.join(__dirname, "..", "public", relativePath);
  fs.unlink(fullPath, () => {});
};

module.exports = { deleteFile };