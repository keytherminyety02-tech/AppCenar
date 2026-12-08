const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const { isGuest } = require("../middlewares/auth");
const { validate } = require("../middlewares/validate");
const { uploadSingle } = require("../middlewares/upload");
const {
  loginRules,
  registerUserRules,
  registerCommerceRules,
  forgotPasswordRules,
  resetPasswordRules,
} = require("../validators/authValidators");

// Login
router.get("/", isGuest, authController.showLogin);
router.post("/", isGuest, loginRules, validate, authController.login);

// Registro de cliente o delivery
router.get("/register", isGuest, authController.showRegister);
router.post(
  "/register",
  isGuest,
  uploadSingle("profileImage"),
  registerUserRules,
  validate,
  authController.register
);

// Registro de comercio
router.get("/register-commerce", isGuest, authController.showRegisterCommerce);
router.post(
  "/register-commerce",
  isGuest,
  uploadSingle("logo"),
  registerCommerceRules,
  validate,
  authController.registerCommerce
);

// Activar cuenta (enlace del correo)
router.get("/activate/:token", authController.activate);

// Olvidé mi contraseña
router.get("/forgot-password", isGuest, authController.showForgotPassword);
router.post("/forgot-password", isGuest, forgotPasswordRules, validate, authController.forgotPassword);

// Cambiar contraseña (enlace del correo)
router.get("/reset-password/:token", isGuest, authController.showResetPassword);
router.post("/reset-password/:token", isGuest, resetPasswordRules, validate, authController.resetPassword);

// Cerrar sesión
router.get("/logout", authController.logout);

module.exports = router;