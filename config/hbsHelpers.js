const hbs = require("hbs");

// Comparar dos valores: {{#if (eq a b)}}
hbs.registerHelper("eq", (a, b) => String(a) === String(b));

// Diferente: {{#if (neq a b)}}
hbs.registerHelper("neq", (a, b) => String(a) !== String(b));

// Formato de dinero: RD$ 1,250.00
hbs.registerHelper("money", (value) => {
  const number = Number(value) || 0;
  return "RD$ " + number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
});

// Fecha y hora: 26/11/2026, 2:38 p. m.
hbs.registerHelper("dateTime", (date) => {
  if (!date) return "";
  return new Date(date).toLocaleString("es-DO", {
    timeZone: "America/Santo_Domingo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
});

// Estado del pedido en español
hbs.registerHelper("statusLabel", (status) => {
  const labels = {
    pending: "Pendiente",
    in_progress: "En proceso",
    completed: "Completado",
  };
  return labels[status] || status;
});

// Color de Bootstrap según el estado
hbs.registerHelper("statusColor", (status) => {
  const colors = {
    pending: "warning",
    in_progress: "info",
    completed: "success",
  };
  return colors[status] || "secondary";
});

// Cantidad de elementos de un arreglo
hbs.registerHelper("length", (array) => (Array.isArray(array) ? array.length : 0));

// Para que los formularios recuerden lo escrito: {{json data}}
hbs.registerHelper("json", (value) => JSON.stringify(value));

module.exports = hbs;