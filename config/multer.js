const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Carpeta donde se guardan las imágenes
const uploadDir = path.join(__dirname, "..", "public", "uploads");

// Si la carpeta no existe (por ejemplo, en Railway), se crea
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Dónde y con qué nombre se guarda cada archivo
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, uniqueName + extension);
  },
});

// Solo se aceptan imágenes
const fileFilter = (req, file, cb) => {
  const allowed = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"];
  const extension = path.extname(file.originalname).toLowerCase();

  if (allowed.includes(extension) && file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Solo se permiten imágenes (jpg, jpeg, png, gif, webp, svg)."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // máximo 5 MB
});

module.exports = upload;