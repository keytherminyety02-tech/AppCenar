const crypto = require("crypto");
const User = require("../models/User");
const CommerceType = require("../models/CommerceType");
const { homeByRole } = require("../middlewares/auth");
const { removeUploadedFile } = require("../middlewares/validate");
const { buildSessionUser } = require("../utils/sessionUser");
const { sendActivationEmail, sendResetPasswordEmail } = require("../services/emailService");

const generateToken = () => crypto.randomBytes(32).toString("hex");
const imagePath = (file) => `/uploads/${file.filename}`;

// Buscar un usuario por nombre de usuario o correo
const findByUserNameOrEmail = (value) => {
  const text = value.trim();
  return User.findOne({ $or: [{ userName: text }, { email: text.toLowerCase() }] });
};

// ======================= LOGIN =======================

exports.showLogin = (req, res) => {
  res.render("auth/login", { title: "Iniciar sesión" });
};

exports.login = async (req, res) => {
  try {
    const { userNameOrEmail, password } = req.body;
    const user = await findByUserNameOrEmail(userNameOrEmail);

    if (!user || !(await user.comparePassword(password))) {
      req.session.oldInput = { userNameOrEmail };
      req.flash("error", "El usuario/correo o la contraseña son incorrectos.");
      return res.redirect("/");
    }

    if (!user.isActive) {
      req.session.oldInput = { userNameOrEmail };
      req.flash("error", "Su cuenta está inactiva. Revise su correo para activarla o contacte a un administrador.");
      return res.redirect("/");
    }

    req.session.user = buildSessionUser(user);
    req.session.save(() => res.redirect(homeByRole(user.role)));
  } catch (error) {
    console.error(error);
    req.flash("error", "Ocurrió un error al iniciar sesión.");
    res.redirect("/");
  }
};

// ======================= LOGOUT =======================

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.redirect("/");
  });
};

// ============ REGISTRO DE CLIENTE O DELIVERY ============

exports.showRegister = (req, res) => {
  res.render("auth/register", { title: "Registro de cliente o delivery" });
};

exports.register = async (req, res) => {
  try {
    const { firstName, lastName, phone, email, userName, role, password } = req.body;
    const token = generateToken();

    const user = await User.create({
      firstName,
      lastName,
      phone,
      email,
      userName,
      role,
      password,
      profileImage: imagePath(req.file),
      isActive: false,
      activationToken: token,
    });

    const sent = await sendActivationEmail(user, token);

    if (sent) {
      req.flash("success", "Cuenta creada correctamente. Revise su correo (también la carpeta Spam) para activarla.");
    } else {
      req.flash("error", "La cuenta se creó, pero no se pudo enviar el correo de activación. Contacte a un administrador.");
    }

    res.redirect("/");
  } catch (error) {
    console.error(error);
    removeUploadedFile(req);
    req.flash("error", "Ocurrió un error al crear la cuenta.");
    res.redirect("/register");
  }
};

// ================ REGISTRO DE COMERCIO ================

exports.showRegisterCommerce = async (req, res) => {
  const commerceTypes = await CommerceType.find().sort({ name: 1 }).lean();
  res.render("auth/register-commerce", { title: "Registro de comercio", commerceTypes });
};

exports.registerCommerce = async (req, res) => {
  try {
    const { commerceName, phone, email, userName, openingTime, closingTime, commerceType, password } = req.body;
    const token = generateToken();

    const user = await User.create({
      commerceName,
      phone,
      email,
      userName,
      openingTime,
      closingTime,
      commerceType,
      password,
      role: "commerce",
      logo: imagePath(req.file),
      isActive: false,
      activationToken: token,
    });

    const sent = await sendActivationEmail(user, token);

    if (sent) {
      req.flash("success", "Comercio registrado correctamente. Revise su correo (también la carpeta Spam) para activarlo.");
    } else {
      req.flash("error", "El comercio se creó, pero no se pudo enviar el correo de activación. Contacte a un administrador.");
    }

    res.redirect("/");
  } catch (error) {
    console.error(error);
    removeUploadedFile(req);
    req.flash("error", "Ocurrió un error al registrar el comercio.");
    res.redirect("/register-commerce");
  }
};

// =================== ACTIVAR CUENTA ===================

exports.activate = async (req, res) => {
  try {
    const user = await User.findOne({ activationToken: req.params.token });

    if (!user) {
      req.flash("error", "El enlace de activación no es válido o ya fue utilizado.");
      return res.redirect("/");
    }

    user.isActive = true;
    user.activationToken = undefined;
    await user.save();

    req.flash("success", "¡Cuenta activada! Ya puede iniciar sesión.");
    res.redirect("/");
  } catch (error) {
    console.error(error);
    req.flash("error", "Ocurrió un error al activar la cuenta.");
    res.redirect("/");
  }
};

// ================= OLVIDÉ MI CONTRASEÑA =================

exports.showForgotPassword = (req, res) => {
  res.render("auth/forgot-password", { title: "Restablecer contraseña" });
};

exports.forgotPassword = async (req, res) => {
  try {
    const { userNameOrEmail } = req.body;
    const user = await findByUserNameOrEmail(userNameOrEmail);

    if (!user) {
      req.session.oldInput = { userNameOrEmail };
      req.flash("error", "No existe ningún usuario con ese nombre de usuario o correo.");
      return res.redirect("/forgot-password");
    }

    const token = generateToken();
    user.resetToken = token;
    user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hora
    await user.save();

    const sent = await sendResetPasswordEmail(user, token);

    if (sent) {
      req.flash("success", "Le enviamos un correo con el enlace para cambiar su contraseña (revise también Spam).");
    } else {
      req.flash("error", "No se pudo enviar el correo. Intente más tarde.");
    }

    res.redirect("/");
  } catch (error) {
    console.error(error);
    req.flash("error", "Ocurrió un error al solicitar el cambio de contraseña.");
    res.redirect("/forgot-password");
  }
};

// ================= CAMBIAR CONTRASEÑA =================

const findValidResetUser = (token) =>
  User.findOne({ resetToken: token, resetTokenExpires: { $gt: new Date() } });

exports.showResetPassword = async (req, res) => {
  const user = await findValidResetUser(req.params.token);

  if (!user) {
    req.flash("error", "El enlace para cambiar la contraseña no es válido o ya expiró.");
    return res.redirect("/forgot-password");
  }

  res.render("auth/reset-password", { title: "Nueva contraseña", token: req.params.token });
};

exports.resetPassword = async (req, res) => {
  try {
    const user = await findValidResetUser(req.params.token);

    if (!user) {
      req.flash("error", "El enlace para cambiar la contraseña no es válido o ya expiró.");
      return res.redirect("/forgot-password");
    }

    user.password = req.body.password; // se encripta sola en el modelo
    user.resetToken = undefined;        // el token ya no se puede volver a usar
    user.resetTokenExpires = undefined;
    await user.save();

    req.flash("success", "Contraseña cambiada correctamente. Ya puede iniciar sesión.");
    res.redirect("/");
  } catch (error) {
    console.error(error);
    req.flash("error", "Ocurrió un error al cambiar la contraseña.");
    res.redirect("/");
  }
};