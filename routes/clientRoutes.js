const express = require("express");
const router = express.Router();

const clientController = require("../controllers/clientController");
const { hasRole } = require("../middlewares/auth");
const { validate } = require("../middlewares/validate");
const { uploadSingle } = require("../middlewares/upload");
const { userProfileRules, addressRules } = require("../validators/clientValidators");

// Todas las rutas de este archivo son solo para clientes
router.use(hasRole("client"));

router.get("/", (req, res) => res.redirect("/client/home"));

// Home y comercios
router.get("/home", clientController.home);
router.get("/commerces", clientController.commerces);

// Catálogo y carrito
router.get("/commerces/:id/catalog", clientController.catalog);
router.post("/commerces/:id/cart/add/:productId", clientController.addToCart);
router.post("/commerces/:id/cart/remove/:productId", clientController.removeFromCart);

// Confirmar pedido
router.get("/checkout", clientController.showCheckout);
router.post("/checkout", clientController.createOrder);

// Mis pedidos
router.get("/orders", clientController.orders);
router.get("/orders/:id", clientController.orderDetail);

// Mis direcciones
router.get("/addresses", clientController.addresses);
router.get("/addresses/create", clientController.showCreateAddress);
router.post("/addresses/create", addressRules, validate, clientController.createAddress);
router.get("/addresses/:id/edit", clientController.showEditAddress);
router.post("/addresses/:id/edit", addressRules, validate, clientController.editAddress);
router.get("/addresses/:id/delete", clientController.showDeleteAddress);
router.post("/addresses/:id/delete", clientController.deleteAddress);

// Mis favoritos
router.get("/favorites", clientController.favorites);
router.post("/favorites/:commerceId/toggle", clientController.toggleFavorite);

// Mi perfil
router.get("/profile", clientController.showProfile);
router.post(
  "/profile",
  uploadSingle("profileImage"),
  userProfileRules,
  validate,
  clientController.updateProfile
);

module.exports = router;