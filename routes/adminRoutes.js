const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const { hasRole } = require("../middlewares/auth");
const { validate } = require("../middlewares/validate");
const { uploadSingle } = require("../middlewares/upload");
const {
  adminCreateRules,
  adminEditRules,
  configurationRules,
  commerceTypeCreateRules,
  commerceTypeEditRules,
} = require("../validators/adminValidators");

// Todas las rutas de este archivo son solo para administradores
router.use(hasRole("admin"));

router.get("/", (req, res) => res.redirect("/admin/home"));

// Dashboard
router.get("/home", adminController.dashboard);

// Listados
router.get("/clients", adminController.clients);
router.get("/deliveries", adminController.deliveries);
router.get("/commerces", adminController.commerces);
router.post("/users/:id/toggle-status", adminController.toggleStatus);

// Configuración
router.get("/configuration", adminController.configuration);
router.get("/configuration/edit", adminController.showEditConfiguration);
router.post("/configuration/edit", configurationRules, validate, adminController.editConfiguration);

// Administradores
router.get("/admins", adminController.admins);
router.get("/admins/create", adminController.showCreateAdmin);
router.post("/admins/create", adminCreateRules, validate, adminController.createAdmin);
router.get("/admins/:id/edit", adminController.showEditAdmin);
router.post("/admins/:id/edit", adminEditRules, validate, adminController.editAdmin);

// Tipos de comercio
router.get("/commerce-types", adminController.commerceTypes);
router.get("/commerce-types/create", adminController.showCreateCommerceType);
router.post(
  "/commerce-types/create",
  uploadSingle("icon"),
  commerceTypeCreateRules,
  validate,
  adminController.createCommerceType
);
router.get("/commerce-types/:id/edit", adminController.showEditCommerceType);
router.post(
  "/commerce-types/:id/edit",
  uploadSingle("icon"),
  commerceTypeEditRules,
  validate,
  adminController.editCommerceType
);
router.get("/commerce-types/:id/delete", adminController.showDeleteCommerceType);
router.post("/commerce-types/:id/delete", adminController.deleteCommerceType);

module.exports = router;