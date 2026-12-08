const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const Category = require("../models/Category");
const Product = require("../models/Product");
const { removeUploadedFile } = require("../middlewares/validate");
const { deleteFile } = require("../utils/files");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const imagePath = (file) => `/uploads/${file.filename}`;
const myId = (req) => req.session.user.id;

// ============================== HOME ==============================

exports.home = async (req, res) => {
  const orders = await Order.find({ commerce: myId(req) })
    .sort({ createdAt: -1 })
    .populate("commerce", "commerceName logo")
    .lean();

  res.render("commerce/home", { title: "Home del comercio", orders });
};

// ======================== DETALLE DE PEDIDO ========================

const findMyOrder = (req) => {
  if (!isValidId(req.params.id)) return null;
  return Order.findOne({ _id: req.params.id, commerce: myId(req) })
    .populate("commerce", "commerceName logo")
    .populate("delivery", "firstName lastName phone")
    .lean();
};

exports.orderDetail = async (req, res) => {
  const order = await findMyOrder(req);

  if (!order) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/commerce/home");
  }

  res.render("commerce/order-detail", { title: "Detalle del pedido", order });
};

// Asignar automáticamente el primer delivery disponible
exports.assignDelivery = async (req, res) => {
  if (!isValidId(req.params.id)) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/commerce/home");
  }

  const order = await Order.findOne({ _id: req.params.id, commerce: myId(req) });

  if (!order) {
    req.flash("error", "El pedido no existe.");
    return res.redirect("/commerce/home");
  }

  if (order.status !== "pending") {
    req.flash("error", "Solo se puede asignar delivery a pedidos pendientes.");
    return res.redirect(`/commerce/orders/${order._id}`);
  }

  // Busca un delivery activo y disponible, y en la misma operación lo marca como ocupado
  const delivery = await User.findOneAndUpdate(
    { role: "delivery", isActive: true, isAvailable: true },
    { isAvailable: false },
    { sort: { updatedAt: 1 } }
  );

  if (!delivery) {
    req.flash("error", "No hay delivery disponible en este momento. Intente más tarde.");
    return res.redirect(`/commerce/orders/${order._id}`);
  }

  order.delivery = delivery._id;
  order.status = "in_progress";
  await order.save();

  req.flash("success", `Pedido asignado a ${delivery.firstName} ${delivery.lastName}. Ahora está en proceso.`);
  res.redirect(`/commerce/orders/${order._id}`);
};

// ============================== PERFIL ==============================

exports.showProfile = async (req, res) => {
  const commerce = await User.findById(myId(req)).lean();
  const form = { ...commerce, ...res.locals.old };
  res.render("commerce/profile", { title: "Mi perfil", form, commerce });
};

exports.updateProfile = async (req, res) => {
  const commerce = await User.findById(myId(req));
  const { email, phone, openingTime, closingTime } = req.body;

  commerce.email = email;
  commerce.phone = phone;
  commerce.openingTime = openingTime;
  commerce.closingTime = closingTime;

  if (req.file) {
    deleteFile(commerce.logo);
    commerce.logo = imagePath(req.file);
  }

  await commerce.save();
  req.session.user.email = commerce.email;

  req.flash("success", "Perfil actualizado correctamente.");
  res.redirect("/commerce/profile");
};

// ============================ CATEGORÍAS ============================

exports.categories = async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ commerce: myId(req) }).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { commerce: new mongoose.Types.ObjectId(myId(req)) } },
      { $group: { _id: "$category", total: { $sum: 1 } } },
    ]),
  ]);

  const countMap = counts.reduce((map, row) => {
    map[String(row._id)] = row.total;
    return map;
  }, {});

  const list = categories.map((c) => ({ ...c, productCount: countMap[String(c._id)] || 0 }));

  res.render("commerce/categories", { title: "Categorías", categories: list });
};

const findMyCategory = (req) => {
  if (!isValidId(req.params.id)) return null;
  return Category.findOne({ _id: req.params.id, commerce: myId(req) });
};

exports.showCreateCategory = (req, res) => {
  res.render("commerce/category-form", {
    title: "Crear categoría",
    isEdit: false,
    action: "/commerce/categories/create",
    form: res.locals.old,
  });
};

exports.createCategory = async (req, res) => {
  const { name, description } = req.body;
  await Category.create({ name, description, commerce: myId(req) });

  req.flash("success", "Categoría creada correctamente.");
  res.redirect("/commerce/categories");
};

exports.showEditCategory = async (req, res) => {
  const category = await findMyCategory(req);

  if (!category) {
    req.flash("error", "La categoría no existe.");
    return res.redirect("/commerce/categories");
  }

  res.render("commerce/category-form", {
    title: "Editar categoría",
    isEdit: true,
    action: `/commerce/categories/${category._id}/edit`,
    form: { ...category.toObject(), ...res.locals.old },
  });
};

exports.editCategory = async (req, res) => {
  const category = await findMyCategory(req);

  if (!category) {
    req.flash("error", "La categoría no existe.");
    return res.redirect("/commerce/categories");
  }

  category.name = req.body.name;
  category.description = req.body.description;
  await category.save();

  req.flash("success", "Categoría actualizada correctamente.");
  res.redirect("/commerce/categories");
};

exports.showDeleteCategory = async (req, res) => {
  const category = await findMyCategory(req);

  if (!category) {
    req.flash("error", "La categoría no existe.");
    return res.redirect("/commerce/categories");
  }

  res.render("commerce/category-delete", { title: "Eliminar categoría", category: category.toObject() });
};

exports.deleteCategory = async (req, res) => {
  const category = await findMyCategory(req);

  if (!category) {
    req.flash("error", "La categoría no existe.");
    return res.redirect("/commerce/categories");
  }

  const productCount = await Product.countDocuments({ category: category._id });

  if (productCount > 0) {
    req.flash("error", `No se puede eliminar la categoría porque tiene ${productCount} producto(s). Elimínelos o cámbielos de categoría primero.`);
    return res.redirect("/commerce/categories");
  }

  await category.deleteOne();

  req.flash("success", "Categoría eliminada correctamente.");
  res.redirect("/commerce/categories");
};

// ============================ PRODUCTOS ============================

exports.products = async (req, res) => {
  const products = await Product.find({ commerce: myId(req) })
    .sort({ createdAt: -1 })
    .populate("category", "name")
    .lean();

  res.render("commerce/products", { title: "Productos", products });
};

const myCategories = (req) => Category.find({ commerce: myId(req) }).sort({ name: 1 }).lean();

const findMyProduct = (req) => {
  if (!isValidId(req.params.id)) return null;
  return Product.findOne({ _id: req.params.id, commerce: myId(req) });
};

exports.showCreateProduct = async (req, res) => {
  res.render("commerce/product-form", {
    title: "Crear producto",
    isEdit: false,
    action: "/commerce/products/create",
    form: res.locals.old,
    categories: await myCategories(req),
  });
};

exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;

    await Product.create({
      name,
      description,
      price: Number(price),
      category,
      image: imagePath(req.file),
      commerce: myId(req),
    });

    req.flash("success", "Producto creado correctamente.");
    res.redirect("/commerce/products");
  } catch (error) {
    console.error(error);
    removeUploadedFile(req);
    req.flash("error", "Ocurrió un error al crear el producto.");
    res.redirect("/commerce/products/create");
  }
};

exports.showEditProduct = async (req, res) => {
  const product = await findMyProduct(req);

  if (!product) {
    req.flash("error", "El producto no existe.");
    return res.redirect("/commerce/products");
  }

  res.render("commerce/product-form", {
    title: "Editar producto",
    isEdit: true,
    action: `/commerce/products/${product._id}/edit`,
    form: { ...product.toObject(), ...res.locals.old },
    categories: await myCategories(req),
  });
};

exports.editProduct = async (req, res) => {
  const product = await findMyProduct(req);

  if (!product) {
    removeUploadedFile(req);
    req.flash("error", "El producto no existe.");
    return res.redirect("/commerce/products");
  }

  const { name, description, price, category } = req.body;
  product.name = name;
  product.description = description;
  product.price = Number(price);
  product.category = category;

  if (req.file) {
    deleteFile(product.image);
    product.image = imagePath(req.file);
  }

  await product.save();

  req.flash("success", "Producto actualizado correctamente.");
  res.redirect("/commerce/products");
};

exports.showDeleteProduct = async (req, res) => {
  const product = await findMyProduct(req);

  if (!product) {
    req.flash("error", "El producto no existe.");
    return res.redirect("/commerce/products");
  }

  res.render("commerce/product-delete", { title: "Eliminar producto", product: product.toObject() });
};

exports.deleteProduct = async (req, res) => {
  const product = await findMyProduct(req);

  if (!product) {
    req.flash("error", "El producto no existe.");
    return res.redirect("/commerce/products");
  }

  deleteFile(product.image);
  await product.deleteOne();

  req.flash("success", "Producto eliminado correctamente.");
  res.redirect("/commerce/products");
};