
SELECT
  (SELECT COUNT(*) FROM supermarkets) AS supermercados,
  (SELECT COUNT(*) FROM branches) AS sucursales,
  (SELECT COUNT(*) FROM products) AS productos,
  (SELECT COUNT(*) FROM prices) AS precios;
