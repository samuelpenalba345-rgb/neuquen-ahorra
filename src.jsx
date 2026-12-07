
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search, MapPin, Store, ShoppingBasket, RefreshCw,
  ArrowUpDown, Tag
} from "lucide-react";
import { supabase } from "./src/supabase.js";
import "./style.css";

const cadenas = [
  "La Anónima",
  "Cooperativa Obrera",
  "Carrefour",
  "Coto",
  "ChangoMás",
  "Hiper ChangoMás",
  "Jumbo",
  "Vea"
];

const dinero = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2
  });

function App() {
  const [precios, setPrecios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [supermercado, setSupermercado] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  async function cargarPrecios() {
    setCargando(true);
    setError("");

    const { data, error } = await supabase
      .from("na_prices")
      .select(`
        id,
        price,
        updated_at,
        na_products ( name, brand, category ),
        na_branches (
          name,
          address,
          na_supermarkets ( name )
        )
      `)
      .order("updated_at", { ascending: false });

    if (error) {
      setError("No se pudieron cargar los precios. Revisá la conexión y las tablas de Supabase.");
      setPrecios([]);
    } else {
      setPrecios(data || []);
    }

    setCargando(false);
  }

  useEffect(() => {
    cargarPrecios();
  }, []);

  const productos = useMemo(() => {
    const grupos = {};

    precios.forEach((item) => {
      const nombre = item.na_products?.name || "Producto";
      const marca = item.na_products?.brand || "";
      const clave = `${nombre}-${marca}`.toLowerCase();

      if (!grupos[clave]) {
        grupos[clave] = {
          name: nombre,
          brand: marca,
          category: item.na_products?.category || "Otros",
          prices: []
        };
      }

      grupos[clave].prices.push({
        price: Number(item.price),
        supermarket: item.na_branches?.na_supermarkets?.name || "Comercio",
        branch: item.na_branches?.name || "",
        address: item.na_branches?.address || "",
        updated: item.updated_at
      });
    });

    return Object.values(grupos).map((producto) => ({
      ...producto,
      prices: producto.prices.sort((a, b) => a.price - b.price)
    }));
  }, [precios]);

  const filtrados = productos.filter((producto) => {
    const texto = `${producto.name} ${producto.brand} ${producto.category}`.toLowerCase();

    const coincideBusqueda = texto.includes(busqueda.toLowerCase());

    const coincideSupermercado =
      supermercado === "Todos" ||
      producto.prices.some((p) => p.supermarket === supermercado);

    return coincideBusqueda && coincideSupermercado;
  });

  return (
    <main className="app">
      <header className="hero">
        <div className="brand">
          <ShoppingBasket size={34} />
          <div>
            <h1>NEUQUÉN AHORRA</h1>
            <p>Comprar mejor, ahorrar más.</p>
          </div>
        </div>

        <h2>Compará precios y ahorrá en tu compra.</h2>
        <p>Consultá los precios publicados por sucursal.</p>
      </header>

      <section className="wrap">
        <div className="searchBox">
          <Search size={20} />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar aceite, leche, arroz..."
          />
        </div>

        <div className="filters">
          <Store size={18} />
          <select
            value={supermercado}
            onChange={(e) => setSupermercado(e.target.value)}
          >
            <option value="Todos">Todos los supermercados</option>
            {cadenas.map((cadena) => (
              <option key={cadena} value={cadena}>{cadena}</option>
            ))}
          </select>

          <button onClick={cargarPrecios} disabled={cargando}>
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

        {cargando && <p>Cargando precios...</p>}

        {!cargando && error && (
          <div className="empty">
            <p>{error}</p>
            <button onClick={cargarPrecios}>Volver a intentar</button>
          </div>
        )}

        {!cargando && !error && filtrados.length === 0 && (
          <div className="empty">
            <ShoppingBasket size={36} />
            <h3>Todavía no hay precios cargados</h3>
            <p>Cuando se publiquen precios en la base de datos aparecerán aquí.</p>
          </div>
        )}

        <div className="offerGrid">
          {filtrados.map((producto) => (
            <article className="offerCard" key={`${producto.name}-${producto.brand}`}>
              <div className="productVisual">
                <ShoppingBasket size={38} />
                <span>{producto.category}</span>
              </div>

              <div className="offerInfo">
                <h3>{producto.name}</h3>
                <p className="muted">{producto.brand}</p>

                {producto.prices.map((p, index) => (
                  <div className="priceRow" key={`${p.supermarket}-${p.branch}-${index}`}>
                    <div>
                      <strong>{p.supermarket}</strong>
                      <p className="muted">{p.branch} {p.address && `· ${p.address}`}</p>
                    </div>
                    <strong className={index === 0 ? "bestPrice" : "price"}>
                      {dinero(p.price)}
                    </strong>
                  </div>
                ))}

                {producto.prices.length > 1 && (
                  <p className="saving">
                    <ArrowUpDown size={15} />
                    Diferencia entre el menor y el mayor:{" "}
                    {dinero(
                      producto.prices[producto.prices.length - 1].price -
                      producto.prices[0].price
                    )}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>

        <p className="disclaimer">
          Los precios corresponden a las publicaciones disponibles en la base
          de datos. Verificá el precio y la vigencia en cada sucursal antes de comprar.
        </p>
      </section>

      <footer>
        <p>© 2026 Neuquén Ahorra · Proyecto independiente</p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);

