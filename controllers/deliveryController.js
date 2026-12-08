const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const { deleteFile } = require("../utils/files");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const imagePath = (file) => `/uploads/${file.filename}`;
const myId = (req) => req.session.user.id;

// =============================== HOME ===============================

exports.home = async (req, res) => {
  const [orders, me] = await Promise.all([
    Order.find({ delivery: myId(req) })
      .sort({ createdAt: -1 })
      .populate("commerce", "commerceName logo")
      .lean(),
    User.findById(myId(req)).select("isAvailable").lean(),
  ]);

  res.render("delivery/home", {
    title: "Home del delivery",
    orders,
    isAvailable: me ? me.isAvailable : true,
  });
};

// ========================= DETALLE DEL PEDIDO =========================

exports.orderDetail = async (req, res) => {
  const order = isValidId(req.params.id)
    ? await Order.findOne({ _id: req.params.id, delivery: myId(req) })
        .populate("commerce", "commerceName logo")
        .populate("client", "firstName lastName phone")
        .lean()
    : null;

  if (!order) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/delivery/home");
  }

  res.render("delivery/order-detail", {
    title: "Detalle del pedido",
    order,
    isInProgress: order.status === "in_progress",
  });
};

// Completar pedido: el pedido pasa a completado y el delivery queda disponible
exports.completeOrder = async (req, res) => {
  if (!isValidId(req.params.id)) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/delivery/home");
  }

  const order = await Order.findOne({ _id: req.params.id, delivery: myId(req) });

  if (!order) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/delivery/home");
  }

  if (order.status !== "in_progress") {
    req.flash("error", "Solo se pueden completar pedidos que están en proceso.");
    return res.redirect(`/delivery/orders/${order._id}`);
  }

  order.status = "completed";
  await order.save();

  await User.updateOne({ _id: myId(req) }, { isAvailable: true });

  req.flash("success", "¡Pedido completado! Ya estás disponible para nuevos pedidos.");
  res.redirect(`/delivery/orders/${order._id}`);
};

// ============================== MI PERFIL ==============================

exports.showProfile = async (req, res) => {
  const delivery = await User.findById(myId(req)).lean();
  res.render("delivery/profile", { title: "Mi perfil", form: { ...delivery, ...res.locals.old } });
};

exports.updateProfile = async (req, res) => {
  const delivery = await User.findById(myId(req));
  const { firstName, lastName, phone } = req.body;

  delivery.firstName = firstName;
  delivery.lastName = lastName;
  delivery.phone = phone;

  if (req.file) {
    deleteFile(delivery.profileImage);
    delivery.profileImage = imagePath(req.file);
  }

  await delivery.save();
  req.session.user.displayName = `${delivery.firstName} ${delivery.lastName}`;

  req.flash("success", "Perfil actualizado correctamente.");
  res.redirect("/delivery/profile");
};
