/**
 * Datos de prueba de AppCenar (Web App)
 * Uso:  npx cross-env NODE_ENV=development node scripts/seedDemo.js
 *       npx cross-env NODE_ENV=production  node scripts/seedDemo.js   (usa .env.production)
 */
const env = process.env.NODE_ENV || "development";
require("dotenv").config({ path: `.env.${env}` });

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const seedDatabase = require("../config/seed");
const User = require("../models/User");
const CommerceType = require("../models/CommerceType");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Address = require("../models/Address");
const Favorite = require("../models/Favorite");
const Order = require("../models/Order");
const Configuration = require("../models/Configuration");

const PASSWORD = "Demo123!";
const IMG_DIR = path.join(__dirname, "..", "public", "img", "demo");

// ------------------------- Imágenes SVG de colores -------------------------
const COLORS = [
  ["#2563eb", "#7c3aed"],
  ["#7c3aed", "#f97316"],
  ["#10b981", "#2563eb"],
  ["#f97316", "#ef4444"],
];
let colorIndex = 0;

const slug = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const makeImage = (name, emoji, label) => {
  const [c1, c2] = COLORS[colorIndex++ % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="400" height="300" rx="28" fill="url(#g)"/>
  <text x="200" y="140" font-size="120" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <text x="200" y="262" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#ffffff" text-anchor="middle">${label}</text>
</svg>`;
  const fileName = `${slug(name)}.svg`;
  fs.writeFileSync(path.join(IMG_DIR, fileName), svg, "utf8");
  return `/img/demo/${fileName}`;
};

// --------------------------------- Datos ---------------------------------
const TYPES = [
  { key: "restaurante", name: "Restaurante", description: "Comida preparada y comida rápida", emoji: "🍽️" },
  { key: "supermercado", name: "Supermercado", description: "Víveres, bebidas y artículos del hogar", emoji: "🛒" },
  { key: "farmacia", name: "Farmacia", description: "Medicamentos y cuidado personal", emoji: "💊" },
];

const COMMERCES = [
  {
    userName: "pizzeria", email: "pizzeria@appcenar.com", name: "Pizzería Don Keyther", type: "restaurante",
    emoji: "🍕", phone: "8095551001", openingTime: "10:00", closingTime: "23:00",
    categories: [
      { name: "Pizzas", description: "Pizzas artesanales", products: [
        ["Pizza Pepperoni", "Pizza mediana con pepperoni y mozzarella", 550, "🍕"],
        ["Pizza Hawaiana", "Pizza mediana con jamón y piña", 500, "🍍"],
      ] },
      { name: "Bebidas", description: "Refrescos y jugos", products: [
        ["Coca-Cola 2L", "Refresco de 2 litros", 150, "🥤"],
        ["Jugo de Chinola", "Jugo natural de 16 onzas", 120, "🧃"],
      ] },
    ],
  },
  {
    userName: "burger", email: "burger@appcenar.com", name: "Burger Station", type: "restaurante",
    emoji: "🍔", phone: "8095551002", openingTime: "11:00", closingTime: "23:59",
    categories: [
      { name: "Hamburguesas", description: "Hamburguesas de res", products: [
        ["Hamburguesa Clásica", "Carne de res, lechuga, tomate y queso", 350, "🍔"],
        ["Hamburguesa Doble Queso", "Doble carne y doble queso cheddar", 450, "🧀"],
      ] },
      { name: "Acompañantes", description: "Para acompañar tu combo", products: [
        ["Papas Fritas", "Porción grande de papas fritas", 150, "🍟"],
        ["Aros de Cebolla", "Aros de cebolla empanizados", 175, "🧅"],
      ] },
    ],
  },
  {
    userName: "supermercado", email: "supermercado@appcenar.com", name: "Supermercado La Económica", type: "supermercado",
    emoji: "🛒", phone: "8095551003", openingTime: "07:00", closingTime: "22:00",
    categories: [
      { name: "Víveres", description: "Productos básicos", products: [
        ["Arroz 5 lb", "Arroz selecto de 5 libras", 225, "🍚"],
        ["Habichuelas Rojas 1 lb", "Habichuelas rojas secas", 95, "🫘"],
      ] },
      { name: "Lácteos", description: "Leche y quesos", products: [
        ["Leche Entera 1 L", "Leche entera pasteurizada", 85, "🥛"],
        ["Queso de Freír 1 lb", "Queso de freír tradicional", 210, "🧀"],
      ] },
    ],
  },
  {
    userName: "farmacia", email: "farmacia@appcenar.com", name: "Farmacia Salud Plus", type: "farmacia",
    emoji: "💊", phone: "8095551004", openingTime: "08:00", closingTime: "21:00",
    categories: [
      { name: "Medicamentos", description: "Medicamentos de venta libre", products: [
        ["Acetaminofén 500 mg", "Caja de 24 tabletas", 120, "💊"],
        ["Vitamina C 1000 mg", "Frasco de 60 tabletas", 250, "🍊"],
      ] },
      { name: "Cuidado Personal", description: "Higiene y cuidado", products: [
        ["Alcohol 70%", "Alcohol isopropílico de 16 oz", 95, "🧴"],
        ["Protector Solar FPS 50", "Protector solar de 120 ml", 450, "☀️"],
      ] },
    ],
  },
];

const DELIVERIES = [
  { userName: "delivery1", firstName: "Carlos", lastName: "Rodríguez", email: "delivery1@appcenar.com", phone: "8295552001", emoji: "🛵" },
  { userName: "delivery2", firstName: "Pedro", lastName: "Martínez", email: "delivery2@appcenar.com", phone: "8295552002", emoji: "🚴" },
];

const CLIENTS = [
  {
    userName: "cliente1", firstName: "María", lastName: "Gómez", email: "cliente1@appcenar.com", phone: "8495553001", emoji: "👩",
    addresses: [
      { name: "Casa", description: "Calle 27 #10, Mirador Norte, Santo Domingo (Edificio azul, Apt 3B)" },
      { name: "Trabajo", description: "Av. Winston Churchill #95, Piantini, Santo Domingo (Torre empresarial, piso 4)" },
    ],
  },
  {
    userName: "cliente2", firstName: "José", lastName: "Fernández", email: "cliente2@appcenar.com", phone: "8495553002", emoji: "👨",
    addresses: [
      { name: "Casa", description: "Calle Duarte #45, Los Mina, Santo Domingo Este (Frente al colmado)" },
      { name: "Universidad", description: "Autopista Las Américas Km 27, La Caleta, Boca Chica (ITLA)" },
    ],
  },
];

const DEMO_USERNAMES = [
  ...COMMERCES.map((c) => c.userName),
  ...DELIVERIES.map((d) => d.userName),
  ...CLIENTS.map((c) => c.userName),
];

// -------------------------------- Helpers --------------------------------
const round2 = (n) => Math.round(n * 100) / 100;
const daysAgo = (days, hour = 13) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 15, 0, 0);
  return date;
};

// Borra los datos de prueba anteriores (se puede correr varias veces)
const resetDemoData = async () => {
  const users = await User.find({ userName: { $in: DEMO_USERNAMES } });
  const userIds = users.map((u) => u._id);

  await Promise.all([
    Order.deleteMany({ $or: [{ client: { $in: userIds } }, { delivery: { $in: userIds } }, { commerce: { $in: userIds } }] }),
    Product.deleteMany({ commerce: { $in: userIds } }),
    Category.deleteMany({ commerce: { $in: userIds } }),
    Favorite.deleteMany({ $or: [{ client: { $in: userIds } }, { commerce: { $in: userIds } }] }),
    Address.deleteMany({ client: { $in: userIds } }),
  ]);
  await User.deleteMany({ _id: { $in: userIds } });
};

// Crea un pedido (en la Web App cada producto va una sola vez)
const createOrder = async ({ client, address, commerce, items, status, delivery, createdAt, itbis }) => {
  const subtotal = round2(items.reduce((sum, p) => sum + p.price, 0));
  const itbisAmount = round2(subtotal * (itbis / 100));

  return Order.create({
    client: client._id,
    commerce: commerce._id,
    delivery: delivery ? delivery._id : null,
    address: { name: address.name, description: address.description },
    items: items.map((p) => ({ product: p._id, name: p.name, price: p.price, image: p.image })),
    subtotal,
    itbisPercentage: itbis,
    itbisAmount,
    total: round2(subtotal + itbisAmount),
    status,
    createdAt,
  });
};

// --------------------------------- Script ---------------------------------
const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Conectado a: ${mongoose.connection.name}`);

  await seedDatabase(); // admin por defecto e ITBIS
  fs.mkdirSync(IMG_DIR, { recursive: true });

  console.log("Borrando datos de prueba anteriores...");
  await resetDemoData();

  // 1. Tipos de comercio (si ya existe uno con ese nombre, se reutiliza)
  const types = {};
  for (const t of TYPES) {
    let type = await CommerceType.findOne({ name: t.name });
    if (!type) {
      type = await CommerceType.create({
        name: t.name,
        description: t.description,
        icon: makeImage(`tipo-${t.key}`, t.emoji, t.name),
      });
    }
    types[t.key] = type;
  }

  // 2. Comercios con categorías y productos
  const commerces = {};
  const products = {};

  for (const c of COMMERCES) {
    const commerce = await User.create({
      userName: c.userName,
      email: c.email,
      password: PASSWORD,
      phone: c.phone,
      role: "commerce",
      isActive: true,
      commerceName: c.name,
      logo: makeImage(`logo-${c.userName}`, c.emoji, c.name),
      openingTime: c.openingTime,
      closingTime: c.closingTime,
      commerceType: types[c.type]._id,
    });
    commerces[c.userName] = commerce;

    for (const cat of c.categories) {
      const category = await Category.create({ name: cat.name, description: cat.description, commerce: commerce._id });

      for (const [name, description, price, emoji] of cat.products) {
        products[name] = await Product.create({
          name,
          description,
          price,
          image: makeImage(`producto-${name}`, emoji, name),
          category: category._id,
          commerce: commerce._id,
        });
      }
    }
  }

  // 3. Delivery
  const deliveries = [];
  for (const d of DELIVERIES) {
    deliveries.push(
      await User.create({
        userName: d.userName,
        firstName: d.firstName,
        lastName: d.lastName,
        email: d.email,
        phone: d.phone,
        password: PASSWORD,
        role: "delivery",
        isActive: true,
        isAvailable: true,
        profileImage: makeImage(`perfil-${d.userName}`, d.emoji, `${d.firstName} ${d.lastName}`),
      })
    );
  }

  // 4. Clientes con direcciones
  const clients = [];
  const addresses = [];
  for (const c of CLIENTS) {
    const client = await User.create({
      userName: c.userName,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email,
      phone: c.phone,
      password: PASSWORD,
      role: "client",
      isActive: true,
      profileImage: makeImage(`perfil-${c.userName}`, c.emoji, `${c.firstName} ${c.lastName}`),
    });
    clients.push(client);

    const clientAddresses = [];
    for (const a of c.addresses) {
      clientAddresses.push(await Address.create({ ...a, client: client._id }));
    }
    addresses.push(clientAddresses);
  }

  // 5. Favoritos
  await Favorite.create([
    { client: clients[0]._id, commerce: commerces.pizzeria._id },
    { client: clients[0]._id, commerce: commerces.burger._id },
    { client: clients[1]._id, commerce: commerces.farmacia._id },
  ]);

  // 6. Pedidos (3 por cliente)
  const config = await Configuration.findOne();
  const itbis = config ? config.itbis : 18;
  const [d1, d2] = deliveries;
  const p = products;

  // Cliente 1
  await createOrder({ client: clients[0], address: addresses[0][0], commerce: commerces.pizzeria, itbis,
    items: [p["Pizza Pepperoni"], p["Coca-Cola 2L"]], status: "completed", delivery: d1, createdAt: daysAgo(3, 19) });

  await createOrder({ client: clients[0], address: addresses[0][1], commerce: commerces.burger, itbis,
    items: [p["Hamburguesa Clásica"], p["Papas Fritas"]], status: "completed", delivery: d2, createdAt: daysAgo(1, 13) });

  await createOrder({ client: clients[0], address: addresses[0][0], commerce: commerces.supermercado, itbis,
    items: [p["Arroz 5 lb"], p["Leche Entera 1 L"]], status: "pending", createdAt: daysAgo(0, 10) });

  // Cliente 2
  await createOrder({ client: clients[1], address: addresses[1][0], commerce: commerces.farmacia, itbis,
    items: [p["Vitamina C 1000 mg"], p["Alcohol 70%"]], status: "in_progress", delivery: d1, createdAt: daysAgo(0, 9) });

  await createOrder({ client: clients[1], address: addresses[1][1], commerce: commerces.pizzeria, itbis,
    items: [p["Pizza Hawaiana"], p["Jugo de Chinola"]], status: "pending", createdAt: daysAgo(0, 11) });

  await createOrder({ client: clients[1], address: addresses[1][0], commerce: commerces.burger, itbis,
    items: [p["Hamburguesa Doble Queso"], p["Aros de Cebolla"]], status: "pending", createdAt: daysAgo(0, 12) });

  // Delivery 1 ocupado (tiene un pedido en proceso); delivery 2 libre
  await User.updateOne({ _id: d1._id }, { isAvailable: false });
  await User.updateOne({ _id: d2._id }, { isAvailable: true });

  console.log("\n✅ Datos de prueba creados en:", mongoose.connection.name);
  console.log("\nCREDENCIALES (contraseña de todos los de prueba: Demo123!)");
  console.table([
    { rol: "Admin", usuario: "admin", clave: "Admin123!" },
    ...COMMERCES.map((c) => ({ rol: "Comercio", usuario: c.userName, clave: PASSWORD })),
    ...DELIVERIES.map((d) => ({ rol: "Delivery", usuario: d.userName, clave: PASSWORD })),
    ...CLIENTS.map((c) => ({ rol: "Cliente", usuario: c.userName, clave: PASSWORD })),
  ]);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Error creando los datos de prueba:", error);
  await mongoose.disconnect();
  process.exit(1);
});