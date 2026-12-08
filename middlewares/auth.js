// Ruta del home según el rol del usuario
const homeByRole = (role) => {
  const homes = {
    client: "/client/home",
    commerce: "/commerce/home",
    delivery: "/delivery/home",
    admin: "/admin/home",
  };
  return homes[role] || "/";
};

// Solo deja pasar si hay una sesión activa
const isAuthenticated = (req, res, next) => {
  if (!req.session.user) {
    req.flash("error", "Debe iniciar sesión para acceder a esta página.");
    return res.redirect("/");
  }
  next();
};

// Para login y registro: si ya está logueado, lo manda a su home
const isGuest = (req, res, next) => {
  if (req.session.user) {
    return res.redirect(homeByRole(req.session.user.role));
  }
  next();
};

// Solo deja pasar si el usuario tiene el rol indicado
const hasRole = (role) => (req, res, next) => {
  if (!req.session.user) {
    req.flash("error", "Debe iniciar sesión para acceder a esta página.");
    return res.redirect("/");
  }
  if (req.session.user.role !== role) {
    req.flash("error", "No tiene permiso para acceder a esa sección.");
    return res.redirect(homeByRole(req.session.user.role));
  }
  next();
};

module.exports = { homeByRole, isAuthenticated, isGuest, hasRole };