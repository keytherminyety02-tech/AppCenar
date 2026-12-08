// Arma el objeto del usuario que se guarda en la sesión
const buildSessionUser = (user) => ({
  id: user._id.toString(),
  userName: user.userName,
  email: user.email,
  role: user.role,
  displayName:
    user.role === "commerce"
      ? user.commerceName
      : `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.userName,
});

module.exports = { buildSessionUser };