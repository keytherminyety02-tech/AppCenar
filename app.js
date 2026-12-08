// 1. Cargar las variables del entorno (.env.development o .env.qa)
const env = process.env.NODE_ENV || "development";
require("dotenv").config({ path: `.env.${env}` });

const express = require("express");
const path = require("path");
const session = require("express-session");
const connectMongo = require("connect-mongo");
const flash = require("connect-flash");
const hbs = require("./config/hbsHelpers");
const connectDB = require("./config/db");
const seedDatabase = require("./config/seed");
const { buildMenu, ROLE_LABELS } = require("./utils/menu");

// Rutas
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const commerceRoutes = require("./routes/commerceRoutes");
const clientRoutes = require("./routes/clientRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");

// Compatibilidad con distintas versiones de connect-mongo
const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;

const app = express();

// Necesario en Railway (la app está detrás de un proxy)
app.set("trust proxy", 1);

// 2. Motor de vistas Handlebars + partials
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));
hbs.registerPartials(path.join(__dirname, "views", "partials"));

// 3. Leer datos de formularios
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// 4. Archivos públicos (css, imágenes subidas)
app.use(express.static(path.join(__dirname, "public")));

// 5. Sesiones (se guardan en MongoDB)
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: "sessions",
    }),
    cookie: {
      maxAge: 1000 * 60 * 60 * 8, // 8 horas
    },
  })
);

// 6. Mensajes flash
app.use(flash());

// 7. Variables disponibles en TODAS las vistas
app.use((req, res, next) => {
  const user = req.session.user || null;

  res.locals.user = user;
  res.locals.isLoggedIn = !!user;
  res.locals.successMessages = req.flash("success");
  res.locals.errorMessages = req.flash("error");

  // Datos que el usuario había escrito en un formulario con errores
  res.locals.old = req.session.oldInput || {};
  delete req.session.oldInput;

  // Menú lateral según el rol, marcando la página actual
  res.locals.currentPath = req.path;
  res.locals.roleLabel = user ? ROLE_LABELS[user.role] : "";
  res.locals.menu = user ? buildMenu(user.role, req.path) : { left: [], right: [] };

  next();
});

// 8. Rutas
app.use("/", authRoutes);
app.use("/admin", adminRoutes);
app.use("/commerce", commerceRoutes);
app.use("/client", clientRoutes);
app.use("/delivery", deliveryRoutes);

// 9. Página no encontrada (404)
app.use((req, res) => {
  res.status(404).render("error", {
    title: "Página no encontrada",
    code: 404,
    message: "La página que buscas no existe.",
  });
});

// 10. Error general (500)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render("error", {
    title: "Error",
    code: 500,
    message: "Ocurrió un error inesperado en el servidor.",
  });
});

// 11. Conectar a la base de datos, crear datos iniciales y levantar el servidor
const PORT = process.env.PORT || 3000;

connectDB()
  .then(() => seedDatabase())
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  });