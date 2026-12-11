// Proxy de /api al API Quarkus de Polyedro (mismo backend que polyedro-editorial).
const target = process.env.POLYEDRO_API_PROXY || "http://localhost:8888";
module.exports = {
  "/api": { target, secure: true, changeOrigin: true, timeout: 300000, proxyTimeout: 300000, pathRewrite: { "^/api": "" } },
};
