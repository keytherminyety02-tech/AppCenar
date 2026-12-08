const express = require("express");
const router = express.Router();

const deliveryController = require("../controllers/deliveryController");
const { hasRole } = require("../middlewares/auth");
const { validate } = require("../middlewares/validate");
const { uploadSingle } = require("../middlewares/upload");
const { userProfileRules } = require("../validators/clientValidators");

// Todas las rutas de este archivo son solo para delivery
router.use(hasRole("delivery"));

router.get("/", (req, res) => res.redirect("/delivery/home"));

// Home y pedidos
router.get("/home", deliveryController.home);
router.get("/orders/:id", deliveryController.orderDetail);
router.post("/orders/:id/complete", deliveryController.completeOrder);

// Mi perfil
router.get("/profile", deliveryController.showProfile);
router.post(
  "/profile",
  uploadSingle("profileImage"),
  userProfileRules,
  validate,
  deliveryController.updateProfile
);

module.exports = router;