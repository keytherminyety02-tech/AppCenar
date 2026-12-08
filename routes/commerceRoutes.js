const express = require("express");
const router = express.Router();

const commerceController = require("../controllers/commerceController");
const { hasRole } = require("../middlewares/auth");
const { validate } = require("../middlewares/validate");
const { uploadSingle } = require("../middlewares/upload");
const {
  profileRules,
  categoryRules,
  productCreateRules,
  productEditRules,
} = require("../validators/commerceValidators");

// Todas las rutas de este archivo son solo para comercios
router.use(hasRole("commerce"));

router.get("/", (req, res) => res.redirect("/commerce/home"));

// Home y pedidos
router.get("/home", commerceController.home);
router.get("/orders/:id", commerceController.orderDetail);
router.post("/orders/:id/assign-delivery", commerceController.assignDelivery);

// Perfil
router.get("/profile", commerceController.showProfile);
router.post("/profile", uploadSingle("logo"), profileRules, validate, commerceController.updateProfile);

// Categorías
router.get("/categories", commerceController.categories);
router.get("/categories/create", commerceController.showCreateCategory);
router.post("/categories/create", categoryRules, validate, commerceController.createCategory);
router.get("/categories/:id/edit", commerceController.showEditCategory);
router.post("/categories/:id/edit", categoryRules, validate, commerceController.editCategory);
router.get("/categories/:id/delete", commerceController.showDeleteCategory);
router.post("/categories/:id/delete", commerceController.deleteCategory);

// Productos
router.get("/products", commerceController.products);
router.get("/products/create", commerceController.showCreateProduct);
router.post(
  "/products/create",
  uploadSingle("image"),
  productCreateRules,
  validate,
  commerceController.createProduct
);
router.get("/products/:id/edit", commerceController.showEditProduct);
router.post(
  "/products/:id/edit",
  uploadSingle("image"),
  productEditRules,
  validate,
  commerceController.editProduct
);
router.get("/products/:id/delete", commerceController.showDeleteProduct);
router.post("/products/:id/delete", commerceController.deleteProduct);

module.exports = router;