
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Store,
  ShoppingBasket,
  RefreshCw,
  ArrowUpDown,
  Tag,
  MapPin
} from "lucide-react";
import { supabase } from "./src/supabase.js";
import "./style.css";

const dinero = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS"
  });

function App() {
  const [precios, setPrecios] = useState([]);
  const [supermercados, setSupermercados] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  async function cargarDatos() {
    setCargando(true);
    setError("");

    try {
      const [p, pr, s, b] = await Promise.all([
        supabase.from("prices").select("*"),
        supabase.from("products").select("*"),
        supabase.from("supermarkets").select("*"),
        supabase.from("branches").select("*")
      ]);

      if (p.error) throw p.error;
      if (pr.error) throw pr.error;
      if (s.error) throw s.error;
      if (b.error) throw b.error;

      const productos = pr.data || [];
      const cadenas = s.data || [];
      const sucursales = b.data || [];

      setSupermercados(cadenas);

      const resultado = (p.data || []).map((precio) => {
        const producto = productos.find(
          x => Number(x.id) === Number(precio.product_id)
        );

        const sucursal = sucursales.find(
          x => Number(x.id) === Number(precio.branch_id)
        );

        const supermercado = cadenas.find(
          x => Number(x.id) === Number(sucursal?.supermarket_id)
        );

        return {
          id: precio.id,
          price: Number(precio.price),
          updated: precio.updated_at,
          name: producto?.name || "Producto sin nombre",
          brand: producto?.brand || "",
          category: producto?.category || "Otros",
          barcode: producto?.barcode || "",
          branch: sucursal?.name || "Sucursal",
          address: sucursal?.address || "",
          city: sucursal?.city || "",
          supermarket: supermercado?.name || "Comercio"
        };
      });

      setPrecios(resultado);

    } catch (e) {
      console.error("Error cargando datos:", e);
      setError(
        "Error de Supabase: " + (e?.message || String(e))
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  const filtrados = useMemo(() => {
    const texto = busqueda.toLowerCase();

    return precios
      .filter(p => {
        const coincide =
          `${p.name} ${p.brand} ${p.category} ${p.barcode}`
            .toLowerCase()
            .includes(texto);

        const coincideSupermercado =
          filtro === "Todos" || p.supermarket === filtro;

        return coincide && coincideSupermercado;
      })
      .sort((a, b) => a.price - b.price);
  }, [precios, busqueda, filtro]);

  const grupos = useMemo(() => {
    const resultado = {};

    filtrados.forEach(p => {
      const clave = `${p.name}-${p.brand}`;

      if (!resultado[clave]) {
        resultado[clave] = {
          name: p.name,
          brand: p.brand,
          category: p.category,
          barcode: p.barcode,
          prices: []
        };
      }

      resultado[clave].prices.push(p);
    });

    return Object.values(resultado);
  }, [filtrados]);

  return (
    <main className="app">
      <header className="hero">
        <div className="brand">
          <ShoppingBasket size={36} />
          <div>
            <h1>NEUQUÉN AHORRA</h1>
            <p>Comprar mejor, ahorrar más.</p>
          </div>
        </div>

        <h2>Compará precios y ahorrá en tu compra.</h2>
        <p>Precios publicados por supermercados y sucursales.</p>
      </header>

      <section className="wrap">
        <div className="searchBox">
          <Search size={20} />
          <input
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            placeholder="Buscar producto o código de barras..."
          />
        </div>

        <div className="filters">
          <Store size={18} />
          <select
            value={filtro}
            onChange={e => setFiltro(e.target.value)}
          >
            <option value="Todos">Todos los supermercados</option>
            {supermercados.map(s => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <button onClick={cargarDatos} disabled={cargando}>
            <RefreshCw size={17} />
            Actualizar
          </button>
        </div>

        <div className="sectionTitle">
          <div>
            <span>COMPARADOR DE PRECIOS</span>
            <h2>Productos disponibles</h2>
          </div>
          <Tag size={26} />
        </div>

        {cargando && <p>Cargando información...</p>}

        {error && (
          <div className="empty">
            <p>{error}</p>
            <button onClick={cargarDatos}>
              Volver a intentar
            </button>
          </div>
        )}

        {!cargando && !error && grupos.length === 0 && (
          <div className="empty">
            <ShoppingBasket size={38} />
            <h3>Todavía no hay precios publicados</h3>
            <p>
              Los productos aparecerán cuando se carguen precios en Supabase.
            </p>
          </div>
        )}

        <div className="offerGrid">
          {grupos.map((producto, i) => {
            const ordenados = [...producto.prices].sort(
              (a, b) => a.price - b.price
            );

            const diferencia =
              ordenados[ordenados.length - 1].price -
              ordenados[0].price;

            return (
              <article className="offerCard" key={i}>
                <div className="productVisual">
                  <ShoppingBasket size={38} />
                  <span>{producto.category}</span>
                </div>

                <div className="offerInfo">
                  <h3>{producto.name}</h3>
                  <p className="muted">{producto.brand}</p>

                  {producto.barcode && (
                    <p className="muted">
                      EAN: {producto.barcode}
                    </p>
                  )}

                  {ordenados.map(p => (
                    <div className="priceRow" key={p.id}>
                      <div>
                        <strong>{p.supermarket}</strong>
                        <p className="muted">
                          <MapPin size={13} />
                          {p.branch} · {p.address} {p.city}
                        </p>
                      </div>

                      <strong
                        className={
                          p.id === ordenados[0].id
                            ? "bestPrice"
                            : "price"
                        }
                      >
                        {dinero(p.price)}
                      </strong>
                    </div>
                  ))}

                  {ordenados.length > 1 && (
                    <p className="saving">
                      <ArrowUpDown size={15} />
                      Diferencia de precios: {dinero(diferencia)}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="disclaimer">
          Información proveniente de la base de datos de Neuquén Ahorra.
          Los precios deben verificarse en cada sucursal.
        </p>
      </section>

      <footer>
        <p>© 2026 Neuquén Ahorra · Proyecto independiente</p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
