const User = require("../models/User");
const Configuration = require("../models/Configuration");

const seedDatabase = async () => {
  // 1. Crear el administrador por defecto si no existe ninguno
  const adminExists = await User.findOne({ role: "admin" });

  if (!adminExists) {
    await User.create({
      firstName: "Administrador",
      lastName: "Principal",
      cedula: "00000000000",
      userName: "admin",
      email: "admin@appcenar.com",
      password: "Admin123!",
      phone: "8090000000",
      role: "admin",
      isActive: true,
    });
    console.log("Administrador por defecto creado (usuario: admin / clave: Admin123!)");
  }

  // 2. Crear la configuración del ITBIS si no existe
  const configExists = await Configuration.findOne();

  if (!configExists) {
    await Configuration.create({ itbis: 18 });
    console.log("Configuración inicial creada (ITBIS: 18%)");
  }
};

module.exports = seedDatabase;