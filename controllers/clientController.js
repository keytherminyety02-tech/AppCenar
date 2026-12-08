const mongoose = require("mongoose");
const User = require("../models/User");
const CommerceType = require("../models/CommerceType");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Address = require("../models/Address");
const Favorite = require("../models/Favorite");
const Order = require("../models/Order");
const Configuration = require("../models/Configuration");
const { deleteFile } = require("../utils/files");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const imagePath = (file) => `/uploads/${file.filename}`;
const myId = (req) => req.session.user.id;
const round2 = (n) => Math.round(n * 100) / 100;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Comercio activo por id
const findActiveCommerce = (id) => {
  if (!isValidId(id)) return null;
  return User.findOne({ _id: id, role: "commerce", isActive: true }).lean();
};

// =============================== HOME ===============================

exports.home = async (req, res) => {
  const commerceTypes = await CommerceType.find().sort({ name: 1 }).lean();
  res.render("client/home", { title: "Home", commerceTypes });
};

// ======================== LISTADO DE COMERCIOS ========================

exports.commerces = async (req, res) => {
  const type = req.query.type;
  const search = (req.query.search || "").trim();

  if (!isValidId(type)) {
    req.flash("error", "Seleccione un tipo de comercio.");
    return res.redirect("/client/home");
  }

  const commerceType = await CommerceType.findById(type).lean();

  if (!commerceType) {
    req.flash("error", "El tipo de comercio no existe.");
    return res.redirect("/client/home");
  }

  const baseFilter = { role: "commerce", isActive: true, commerceType: commerceType._id };
  const filter = { ...baseFilter };
  if (search) filter.commerceName = { $regex: escapeRegex(search), $options: "i" };

  const [commerces, typeTotal, favorites] = await Promise.all([
    User.find(filter).sort({ commerceName: 1 }).lean(),
    User.countDocuments(baseFilter),
    Favorite.find({ client: myId(req) }).lean(),
  ]);

  const favoriteIds = new Set(favorites.map((f) => String(f.commerce)));
  const list = commerces.map((c) => ({ ...c, isFavorite: favoriteIds.has(String(c._id)) }));

  res.render("client/commerces", {
    title: commerceType.name,
    commerceType,
    commerces: list,
    search,
    typeTotal,
    resultCount: list.length,
    currentUrl: req.originalUrl,
  });
};

// ===================== CATÁLOGO Y CARRITO (EN SESIÓN) =====================

// Productos del carrito, solo si el carrito es de este comercio
const cartItemsFor = (req, commerceId) => {
  const cart = req.session.cart;
  return cart && cart.commerceId === String(commerceId) ? cart.items : [];
};

exports.catalog = async (req, res) => {
  const commerce = await findActiveCommerce(req.params.id);

  if (!commerce) {
    req.flash("error", "El comercio no existe o no está disponible.");
    return res.redirect("/client/home");
  }

  const [categories, products] = await Promise.all([
    Category.find({ commerce: commerce._id }).sort({ name: 1 }).lean(),
    Product.find({ commerce: commerce._id }).sort({ name: 1 }).lean(),
  ]);

  const inCart = new Set(cartItemsFor(req, commerce._id));

  // Productos agrupados por categoría
  const groups = categories
    .map((category) => ({
      ...category,
      products: products
        .filter((p) => String(p.category) === String(category._id))
        .map((p) => ({ ...p, inCart: inCart.has(String(p._id)) })),
    }))
    .filter((group) => group.products.length > 0);

  const cartItems = products.filter((p) => inCart.has(String(p._id)));
  const subtotal = round2(cartItems.reduce((sum, p) => sum + p.price, 0));

  res.render("client/catalog", {
    title: commerce.commerceName,
    commerce,
    groups,
    cartItems,
    subtotal,
  });
};

exports.addToCart = async (req, res) => {
  const { id, productId } = req.params;
  const commerce = await findActiveCommerce(id);

  if (!commerce) {
    req.flash("error", "El comercio no existe o no está disponible.");
    return res.redirect("/client/home");
  }

  const productExists = isValidId(productId) && (await Product.exists({ _id: productId, commerce: commerce._id }));

  if (!productExists) {
    req.flash("error", "El producto no existe.");
    return res.redirect(`/client/commerces/${id}/catalog`);
  }

  // Si el carrito era de otro comercio, se empieza uno nuevo
  if (!req.session.cart || req.session.cart.commerceId !== String(commerce._id)) {
    req.session.cart = { commerceId: String(commerce._id), items: [] };
  }

  // Solo se puede tener un producto de cada uno
  if (!req.session.cart.items.includes(productId)) {
    req.session.cart.items.push(productId);
  }

  res.redirect(`/client/commerces/${id}/catalog`);
};

exports.removeFromCart = (req, res) => {
  const { id, productId } = req.params;

  if (req.session.cart && req.session.cart.commerceId === id) {
    req.session.cart.items = req.session.cart.items.filter((item) => item !== productId);
  }

  res.redirect(`/client/commerces/${id}/catalog`);
};

// ============================ CONFIRMAR PEDIDO ============================

// Calcula todo lo del pedido a partir del carrito
const buildCheckout = async (req) => {
  const cart = req.session.cart;
  if (!cart || !cart.items.length) return null;

  const commerce = await findActiveCommerce(cart.commerceId);
  if (!commerce) return null;

  const items = await Product.find({ _id: { $in: cart.items }, commerce: commerce._id }).lean();
  if (!items.length) return null;

  const config = await Configuration.findOne().lean();
  const itbisPercentage = config ? config.itbis : 18;

  // Fórmula: total = subtotal * (itbis / 100) + subtotal
  const subtotal = round2(items.reduce((sum, p) => sum + p.price, 0));
  const itbisAmount = round2(subtotal * (itbisPercentage / 100));
  const total = round2(subtotal + itbisAmount);

  return { commerce, items, subtotal, itbisPercentage, itbisAmount, total };
};

exports.showCheckout = async (req, res) => {
  const checkout = await buildCheckout(req);

  if (!checkout) {
    req.flash("error", "Su pedido está vacío. Agregue productos desde el catálogo de un comercio.");
    return res.redirect("/client/home");
  }

  const addresses = await Address.find({ client: myId(req) }).sort({ createdAt: -1 }).lean();

  res.render("client/checkout", { title: "Confirmar pedido", ...checkout, addresses });
};

exports.createOrder = async (req, res) => {
  const checkout = await buildCheckout(req);

  if (!checkout) {
    req.flash("error", "Su pedido está vacío. Agregue productos desde el catálogo de un comercio.");
    return res.redirect("/client/home");
  }

  const { addressId } = req.body;
  const address = isValidId(addressId)
    ? await Address.findOne({ _id: addressId, client: myId(req) }).lean()
    : null;

  if (!address) {
    req.flash("error", "Debe seleccionar una de sus direcciones para hacer el pedido.");
    return res.redirect("/client/checkout");
  }

  await Order.create({
    client: myId(req),
    commerce: checkout.commerce._id,
    address: { name: address.name, description: address.description },
    items: checkout.items.map((p) => ({
      product: p._id,
      name: p.name,
      price: p.price,
      image: p.image,
    })),
    subtotal: checkout.subtotal,
    itbisPercentage: checkout.itbisPercentage,
    itbisAmount: checkout.itbisAmount,
    total: checkout.total,
    status: "pending",
  });

  req.session.cart = null;

  req.flash("success", `¡Pedido realizado a ${checkout.commerce.commerceName}! Puede verlo en "Mis pedidos".`);
  res.redirect("/client/home");
};

// ============================== MIS PEDIDOS ==============================

exports.orders = async (req, res) => {
  const orders = await Order.find({ client: myId(req) })
    .sort({ createdAt: -1 })
    .populate("commerce", "commerceName logo")
    .lean();

  res.render("client/orders", { title: "Mis pedidos", orders });
};

exports.orderDetail = async (req, res) => {
  const order = isValidId(req.params.id)
    ? await Order.findOne({ _id: req.params.id, client: myId(req) })
        .populate("commerce", "commerceName logo")
        .lean()
    : null;

  if (!order) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/client/orders");
  }

  res.render("client/order-detail", { title: "Detalle del pedido", order });
};

// ============================ MIS DIRECCIONES ============================

exports.addresses = async (req, res) => {
  const addresses = await Address.find({ client: myId(req) }).sort({ createdAt: -1 }).lean();
  res.render("client/addresses", { title: "Mis direcciones", addresses });
};

const findMyAddress = (req) => {
  if (!isValidId(req.params.id)) return null;
  return Address.findOne({ _id: req.params.id, client: myId(req) });
};

exports.showCreateAddress = (req, res) => {
  res.render("client/address-form", {
    title: "Crear dirección",
    isEdit: false,
    action: "/client/addresses/create",
    form: res.locals.old,
  });
};

exports.createAddress = async (req, res) => {
  const { name, description } = req.body;
  await Address.create({ name, description, client: myId(req) });

  req.flash("success", "Dirección creada correctamente.");
  res.redirect("/client/addresses");
};

exports.showEditAddress = async (req, res) => {
  const address = await findMyAddress(req);

  if (!address) {
    req.flash("error", "La dirección no existe.");
    return res.redirect("/client/addresses");
  }

  res.render("client/address-form", {
    title: "Editar dirección",
    isEdit: true,
    action: `/client/addresses/${address._id}/edit`,
    form: { ...address.toObject(), ...res.locals.old },
  });
};

exports.editAddress = async (req, res) => {
  const address = await findMyAddress(req);

  if (!address) {
    req.flash("error", "La dirección no existe.");
    return res.redirect("/client/addresses");
  }

  address.name = req.body.name;
  address.description = req.body.description;
  await address.save();

  req.flash("success", "Dirección actualizada correctamente.");
  res.redirect("/client/addresses");
};

exports.showDeleteAddress = async (req, res) => {
  const address = await findMyAddress(req);

  if (!address) {
    req.flash("error", "La dirección no existe.");
    return res.redirect("/client/addresses");
  }

  res.render("client/address-delete", { title: "Eliminar dirección", address: address.toObject() });
};

exports.deleteAddress = async (req, res) => {
  const address = await findMyAddress(req);

  if (!address) {
    req.flash("error", "La dirección no existe.");
    return res.redirect("/client/addresses");
  }

  await address.deleteOne();

  req.flash("success", "Dirección eliminada correctamente.");
  res.redirect("/client/addresses");
};

// ============================== FAVORITOS ==============================

exports.favorites = async (req, res) => {
  const favorites = await Favorite.find({ client: myId(req) })
    .sort({ createdAt: -1 })
    .populate("commerce", "commerceName logo isActive")
    .lean();

  // Solo comercios que existan y estén activos
  const commerces = favorites
    .filter((f) => f.commerce && f.commerce.isActive)
    .map((f) => f.commerce);

  res.render("client/favorites", { title: "Mis favoritos", commerces });
};

// Marcar o desmarcar un comercio como favorito (el corazón)
exports.toggleFavorite = async (req, res) => {
  const redirectTo = req.body.redirect;
  const back = typeof redirectTo === "string" && redirectTo.startsWith("/client/") ? redirectTo : "/client/favorites";
  const { commerceId } = req.params;

  if (!isValidId(commerceId)) {
    req.flash("error", "El comercio no es válido.");
    return res.redirect(back);
  }

  const existing = await Favorite.findOne({ client: myId(req), commerce: commerceId });

  if (existing) {
    await existing.deleteOne();
    req.flash("success", "Comercio eliminado de tus favoritos.");
    return res.redirect(back);
  }

  const commerce = await findActiveCommerce(commerceId);

  if (!commerce) {
    req.flash("error", "El comercio no existe o no está disponible.");
    return res.redirect(back);
  }

  await Favorite.create({ client: myId(req), commerce: commerce._id });
  req.flash("success", `${commerce.commerceName} se agregó a tus favoritos.`);
  res.redirect(back);
};

// =============================== MI PERFIL ===============================

exports.showProfile = async (req, res) => {
  const client = await User.findById(myId(req)).lean();
  res.render("client/profile", { title: "Mi perfil", form: { ...client, ...res.locals.old } });
};

exports.updateProfile = async (req, res) => {
  const client = await User.findById(myId(req));
  const { firstName, lastName, phone } = req.body;

  client.firstName = firstName;
  client.lastName = lastName;
  client.phone = phone;

  if (req.file) {
    deleteFile(client.profileImage);
    client.profileImage = imagePath(req.file);
  }

  await client.save();
  req.session.user.displayName = `${client.firstName} ${client.lastName}`;

  req.flash("success", "Perfil actualizado correctamente.");
  res.redirect("/client/profile");
};