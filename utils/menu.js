// Botón de cerrar sesión (va al final del menú derecho en todos los roles)
const LOGOUT = {
  href: "/logout",
  label: "Cerrar sesión",
  desc: "Salir de la app",
  icon: "box-arrow-right",
  color: "red",
  match: [],
};

// Botones de cada rol: los de la izquierda y los de la derecha
const MENUS = {
  client: {
    left: [
      { href: "/client/home", label: "Home", desc: "Tipos de comercio", icon: "house-door", color: "blue",
        match: ["/client/home", "/client/commerces", "/client/checkout"] },
      { href: "/client/orders", label: "Mis pedidos", desc: "Historial", icon: "receipt", color: "purple",
        match: ["/client/orders"] },
      { href: "/client/addresses", label: "Mis direcciones", desc: "Lugares de entrega", icon: "geo-alt", color: "green",
        match: ["/client/addresses"] },
    ],
    right: [
      { href: "/client/favorites", label: "Mis favoritos", desc: "Comercios guardados", icon: "heart", color: "orange",
        match: ["/client/favorites"] },
      { href: "/client/profile", label: "Mi perfil", desc: "Mis datos", icon: "person-circle", color: "blue",
        match: ["/client/profile"] },
    ],
  },

  commerce: {
    left: [
      { href: "/commerce/home", label: "Home", desc: "Pedidos recibidos", icon: "house-door", color: "blue",
        match: ["/commerce/home", "/commerce/orders"] },
      { href: "/commerce/categories", label: "Categorías", desc: "Organiza tu menú", icon: "collection", color: "purple",
        match: ["/commerce/categories"] },
    ],
    right: [
      { href: "/commerce/products", label: "Productos", desc: "Tu catálogo", icon: "box-seam", color: "orange",
        match: ["/commerce/products"] },
      { href: "/commerce/profile", label: "Perfil", desc: "Datos del comercio", icon: "shop", color: "green",
        match: ["/commerce/profile"] },
    ],
  },

  delivery: {
    left: [
      { href: "/delivery/home", label: "Home", desc: "Mis entregas", icon: "house-door", color: "blue",
        match: ["/delivery/home", "/delivery/orders"] },
    ],
    right: [
      { href: "/delivery/profile", label: "Mi perfil", desc: "Mis datos", icon: "person-circle", color: "purple",
        match: ["/delivery/profile"] },
    ],
  },

  admin: {
    left: [
      { href: "/admin/home", label: "Home", desc: "Dashboard", icon: "speedometer2", color: "blue",
        match: ["/admin/home"] },
      { href: "/admin/clients", label: "Clientes", desc: "Listado", icon: "people", color: "purple",
        match: ["/admin/clients"] },
      { href: "/admin/deliveries", label: "Delivery", desc: "Listado", icon: "bicycle", color: "green",
        match: ["/admin/deliveries"] },
      { href: "/admin/commerces", label: "Comercios", desc: "Listado", icon: "shop", color: "orange",
        match: ["/admin/commerces"] },
    ],
    right: [
      { href: "/admin/configuration", label: "Configuración", desc: "ITBIS", icon: "gear", color: "blue",
        match: ["/admin/configuration"] },
      { href: "/admin/admins", label: "Administradores", desc: "Usuarios admin", icon: "person-gear", color: "purple",
        match: ["/admin/admins"] },
      { href: "/admin/commerce-types", label: "Tipos de comercio", desc: "Restaurante, farmacia...", icon: "tags", color: "green",
        match: ["/admin/commerce-types"] },
    ],
  },
};

// Arma el menú del rol y marca como "active" el botón de la página actual
const buildMenu = (role, currentPath) => {
  const menu = MENUS[role];
  if (!menu) return { left: [], right: [] };

  const markActive = (items) =>
    items.map((item) => ({
      ...item,
      active: item.match.some((prefix) => currentPath.startsWith(prefix)),
    }));

  return {
    left: markActive(menu.left),
    right: markActive([...menu.right, LOGOUT]),
  };
};

const ROLE_LABELS = {
  client: "Cliente",
  commerce: "Comercio",
  delivery: "Delivery",
  admin: "Administrador",
};

module.exports = { buildMenu, ROLE_LABELS };