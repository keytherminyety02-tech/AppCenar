const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Favorite = require("../models/Favorite");
const CommerceType = require("../models/CommerceType");
const Configuration = require("../models/Configuration");
const { removeUploadedFile } = require("../middlewares/validate");
const { deleteFile } = require("../utils/files");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const imagePath = (file) => `/uploads/${file.filename}`;

// Inicio del día de hoy en hora de República Dominicana (UTC-4)
const startOfTodayRD = () => {
  const offset = 4 * 60 * 60 * 1000;
  const nowRD = new Date(Date.now() - offset);
  nowRD.setUTCHours(0, 0, 0, 0);
  return new Date(nowRD.getTime() + offset);
};

// Cuenta pedidos agrupados por un campo (client, commerce o delivery)
const countOrdersBy = async (field, match = {}) => {
  const rows = await Order.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, total: { $sum: 1 } } },
  ]);
  return rows.reduce((map, row) => {
    map[String(row._id)] = row.total;
    return map;
  }, {});
};

// Lista usuarios de un rol con su cantidad de pedidos
const listUsersWithOrders = async (role, field, match = {}) => {
  const [users, counts] = await Promise.all([
    User.find({ role }).sort({ createdAt: -1 }).lean(),
    countOrdersBy(field, match),
  ]);
  return users.map((u) => ({ ...u, orderCount: counts[String(u._id)] || 0 }));
};

// =========================== DASHBOARD ===========================

exports.dashboard = async (req, res) => {
  const [
    totalOrders,
    todayOrders,
    activeCommerces,
    inactiveCommerces,
    activeClients,
    inactiveClients,
    activeDeliveries,
    inactiveDeliveries,
    totalProducts,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfTodayRD() } }),
    User.countDocuments({ role: "commerce", isActive: true }),
    User.countDocuments({ role: "commerce", isActive: false }),
    User.countDocuments({ role: "client", isActive: true }),
    User.countDocuments({ role: "client", isActive: false }),
    User.countDocuments({ role: "delivery", isActive: true }),
    User.countDocuments({ role: "delivery", isActive: false }),
    Product.countDocuments(),
  ]);

  res.render("admin/home", {
    title: "Dashboard",
    stats: {
      totalOrders,
      todayOrders,
      activeCommerces,
      inactiveCommerces,
      activeClients,
      inactiveClients,
      activeDeliveries,
      inactiveDeliveries,
      totalProducts,
    },
  });
};

// ============================ LISTADOS ============================

exports.clients = async (req, res) => {
  const clients = await listUsersWithOrders("client", "client");
  res.render("admin/clients", { title: "Clientes", clients });
};

exports.deliveries = async (req, res) => {
  // Pedidos entregados = pedidos completados por ese delivery
  const deliveries = await listUsersWithOrders("delivery", "delivery", { status: "completed" });
  res.render("admin/deliveries", { title: "Delivery", deliveries });
};

exports.commerces = async (req, res) => {
  const commerces = await listUsersWithOrders("commerce", "commerce");
  res.render("admin/commerces", { title: "Comercios", commerces });
};

// Activar / inactivar cualquier usuario
exports.toggleStatus = async (req, res) => {
  const backTo = {
    client: "/admin/clients",
    delivery: "/admin/deliveries",
    commerce: "/admin/commerces",
    admin: "/admin/admins",
  };

  if (!isValidId(req.params.id)) {
    req.flash("error", "Usuario no válido.");
    return res.redirect("/admin/home");
  }

  const target = await User.findById(req.params.id);

  if (!target) {
    req.flash("error", "El usuario no existe.");
    return res.redirect("/admin/home");
  }

  if (target._id.toString() === req.session.user.id) {
    req.flash("error", "No puede inactivar su propio usuario.");
    return res.redirect(backTo[target.role]);
  }

  const newStatus = !target.isActive;
  await User.updateOne({ _id: target._id }, { isActive: newStatus });

  req.flash("success", `Usuario ${newStatus ? "activado" : "inactivado"} correctamente.`);
  res.redirect(backTo[target.role] || "/admin/home");
};

// ========================= CONFIGURACIÓN =========================

const getConfiguration = async () => {
  const config = await Configuration.findOne();
  return config || Configuration.create({ itbis: 18 });
};

exports.configuration = async (req, res) => {
  const config = await getConfiguration();
  res.render("admin/configuration", { title: "Configuración", config: config.toObject() });
};

exports.showEditConfiguration = async (req, res) => {
  const config = await getConfiguration();
  const form = { itbis: config.itbis, ...res.locals.old };
  res.render("admin/configuration-edit", { title: "Editar configuración", form });
};

exports.editConfiguration = async (req, res) => {
  const config = await getConfiguration();
  config.itbis = Number(req.body.itbis);
  await config.save();

  req.flash("success", "Configuración actualizada correctamente.");
  res.redirect("/admin/configuration");
};

// ======================== ADMINISTRADORES ========================

exports.admins = async (req, res) => {
  const admins = await User.find({ role: "admin" }).sort({ createdAt: 1 }).lean();
  res.render("admin/admins", { title: "Administradores", admins });
};

exports.showCreateAdmin = (req, res) => {
  res.render("admin/admin-form", {
    title: "Crear administrador",
    isEdit: false,
    action: "/admin/admins/create",
    form: res.locals.old,
  });
};

exports.createAdmin = async (req, res) => {
  const { firstName, lastName, cedula, email, userName, password } = req.body;

  await User.create({
    firstName,
    lastName,
    cedula,
    email,
    userName,
    password,
    role: "admin",
    isActive: true,
  });

  req.flash("success", "Administrador creado correctamente.");
  res.redirect("/admin/admins");
};

// Busca un admin que se pueda editar (no puede ser el usuario logueado)
const findEditableAdmin = async (req) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    req.flash("error", "Administrador no válido.");
    return null;
  }

  if (id === req.session.user.id) {
    req.flash("error", "No puede editar su propio usuario.");
    return null;
  }

  const admin = await User.findOne({ _id: id, role: "admin" });
  if (!admin) req.flash("error", "El administrador no existe.");
  return admin;
};

exports.showEditAdmin = async (req, res) => {
  const admin = await findEditableAdmin(req);
  if (!admin) return res.redirect("/admin/admins");

  const form = { ...admin.toObject(), ...res.locals.old };

  res.render("admin/admin-form", {
    title: "Editar administrador",
    isEdit: true,
    action: `/admin/admins/${admin._id}/edit`,
    form,
  });
};

exports.editAdmin = async (req, res) => {
  const admin = await findEditableAdmin(req);
  if (!admin) return res.redirect("/admin/admins");

  const { firstName, lastName, cedula, email, userName, password } = req.body;

  admin.firstName = firstName;
  admin.lastName = lastName;
  admin.cedula = cedula;
  admin.email = email;
  admin.userName = userName;
  if (password) admin.password = password; // se encripta sola en el modelo

  await admin.save();

  req.flash("success", "Administrador actualizado correctamente.");
  res.redirect("/admin/admins");
};

// ======================= TIPOS DE COMERCIO =======================

exports.commerceTypes = async (req, res) => {
  const [types, counts] = await Promise.all([
    CommerceType.find().sort({ name: 1 }).lean(),
    User.aggregate([
      { $match: { role: "commerce" } },
      { $group: { _id: "$commerceType", total: { $sum: 1 } } },
    ]),
  ]);

  const countMap = counts.reduce((map, row) => {
    map[String(row._id)] = row.total;
    return map;
  }, {});

  const commerceTypes = types.map((t) => ({ ...t, commerceCount: countMap[String(t._id)] || 0 }));

  res.render("admin/commerce-types", { title: "Tipos de comercio", commerceTypes });
};

exports.showCreateCommerceType = (req, res) => {
  res.render("admin/commerce-type-form", {
    title: "Crear tipo de comercio",
    isEdit: false,
    action: "/admin/commerce-types/create",
    form: res.locals.old,
  });
};

exports.createCommerceType = async (req, res) => {
  try {
    const { name, description } = req.body;
    await CommerceType.create({ name, description, icon: imagePath(req.file) });

    req.flash("success", "Tipo de comercio creado correctamente.");
    res.redirect("/admin/commerce-types");
  } catch (error) {
    console.error(error);
    removeUploadedFile(req);
    req.flash("error", "Ocurrió un error al crear el tipo de comercio.");
    res.redirect("/admin/commerce-types/create");
  }
};

const findCommerceType = async (req) => {
  if (!isValidId(req.params.id)) return null;
  return CommerceType.findById(req.params.id);
};

exports.showEditCommerceType = async (req, res) => {
  const type = await findCommerceType(req);

  if (!type) {
    req.flash("error", "El tipo de comercio no existe.");
    return res.redirect("/admin/commerce-types");
  }

  res.render("admin/commerce-type-form", {
    title: "Editar tipo de comercio",
    isEdit: true,
    action: `/admin/commerce-types/${type._id}/edit`,
    form: { ...type.toObject(), ...res.locals.old },
  });
};

exports.editCommerceType = async (req, res) => {
  const type = await findCommerceType(req);

  if (!type) {
    removeUploadedFile(req);
    req.flash("error", "El tipo de comercio no existe.");
    return res.redirect("/admin/commerce-types");
  }

  type.name = req.body.name;
  type.description = req.body.description;

  // Si subió un ícono nuevo, se reemplaza y se borra el anterior
  if (req.file) {
    deleteFile(type.icon);
    type.icon = imagePath(req.file);
  }

  await type.save();

  req.flash("success", "Tipo de comercio actualizado correctamente.");
  res.redirect("/admin/commerce-types");
};

exports.showDeleteCommerceType = async (req, res) => {
  const type = await findCommerceType(req);

  if (!type) {
    req.flash("error", "El tipo de comercio no existe.");
    return res.redirect("/admin/commerce-types");
  }

  res.render("admin/commerce-type-delete", { title: "Eliminar tipo de comercio", type: type.toObject() });
};

// Elimina el tipo y TODOS los comercios asociados (con sus datos)
exports.deleteCommerceType = async (req, res) => {
  const type = await findCommerceType(req);

  if (!type) {
    req.flash("error", "El tipo de comercio no existe.");
    return res.redirect("/admin/commerce-types");
  }

  const commerces = await User.find({ role: "commerce", commerceType: type._id }).select("_id logo").lean();
  const commerceIds = commerces.map((c) => c._id);

  // Liberar a los delivery que tenían un pedido en proceso de esos comercios
  const busyOrders = await Order.find({
    commerce: { $in: commerceIds },
    status: "in_progress",
    delivery: { $ne: null },
  }).select("delivery").lean();

  await User.updateMany(
    { _id: { $in: busyOrders.map((o) => o.delivery) } },
    { isAvailable: true }
  );

  const products = await Product.find({ commerce: { $in: commerceIds } }).select("image").lean();

  await Promise.all([
    Order.deleteMany({ commerce: { $in: commerceIds } }),
    Product.deleteMany({ commerce: { $in: commerceIds } }),
    Category.deleteMany({ commerce: { $in: commerceIds } }),
    Favorite.deleteMany({ commerce: { $in: commerceIds } }),
    User.deleteMany({ _id: { $in: commerceIds } }),
  ]);

  // Borrar las imágenes
  commerces.forEach((c) => deleteFile(c.logo));
  products.forEach((p) => deleteFile(p.image));
  deleteFile(type.icon);

  await type.deleteOne();

  req.flash("success", `Tipo de comercio eliminado junto con ${commerceIds.length} comercio(s) asociado(s).`);
  res.redirect("/admin/commerce-types");
};