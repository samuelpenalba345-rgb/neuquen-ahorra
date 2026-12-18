
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search, Store, ShoppingBasket, RefreshCw,
  ArrowUpDown, Tag, MapPin, LogIn, LogOut,
  UserPlus, Check, X, Plus, Trash2
} from "lucide-react";
import { supabase } from "./src/supabase.js";
import "./style.css";

const dinero = (valor) =>
  Number(valor || 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS"
  });

function enlaceWhatsApp(numero, producto, medioPago) {
  let telefono = String(numero || "").replace(/\D/g, "");

  if (telefono.startsWith("549")) {
  } else if (telefono.startsWith("54")) {
    telefono = "549" + telefono.slice(2);
  } else {
    telefono = "549" + telefono;
  }

  const mensaje = encodeURIComponent(
    `Hola, quiero comprar ${producto}. Medio de pago elegido: ${medioPago}. ¿Está disponible?`
  );

  return `https://wa.me/${telefono}?text=${mensaje}`;
}

function App() {
  const [precios, setPrecios] = useState([]);
  const [supermercados, setSupermercados] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [usuario, setUsuario] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [seccion, setSeccion] = useState("inicio");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [kiosco, setKiosco] = useState(null);
  const [misKioscos, setMisKioscos] = useState([]);
  const [misProductos, setMisProductos] = useState([]);
  const [pendientes, setPendientes] = useState([]);
  const [productosPendientes, setProductosPendientes] = useState([]);
  const [medioPago, setMedioPago] = useState("Efectivo");
  const [eliminando, setEliminando] = useState(null);

  const [datos, setDatos] = useState({
    nombre: "",
    responsable: "",
    direccion: "",
    localidad: "Neuquén",
    telefono: "",
    whatsapp: "",
    horario: ""
  });

  const [producto, setProducto] = useState({
    nombre: "",
    marca: "",
    precio: "",
    descripcion: ""
  });

  async function cargarMisProductos(idKiosco) {
    if (!idKiosco) {
      setMisProductos([]);
      return;
    }

    const { data, error } = await supabase
      .from("productos_kioscos")
      .select("*")
      .eq("kiosco_id", idKiosco)
      .order("id", { ascending: false });

    if (error) {
      setMensaje("No se pudieron cargar tus productos: " + error.message);
      return;
    }

    setMisProductos(data || []);
  }

  async function eliminarProducto(id) {
    if (!kiosco || !usuario || eliminando !== null) return;

    const confirmar = window.confirm(
      "¿Estás seguro de que querés eliminar este producto? Esta acción no se puede deshacer."
    );

    if (!confirmar) return;

    setEliminando(id);
    setMensaje("");

    const { error } = await supabase
      .from("productos_kioscos")
      .delete()
      .eq("id", id)
      .eq("kiosco_id", kiosco.id);

    if (error) {
      setMensaje("No se pudo eliminar el producto: " + error.message);
      setEliminando(null);
      return;
    }

    setMensaje("Producto eliminado correctamente.");
    await cargarMisProductos(kiosco.id);
    await cargarDatos();
    setEliminando(null);
  }

  async function cargarDatos() {
    setCargando(true);
    setError("");

    try {
      const [p, pr, s, b, k, pk] = await Promise.all([
        supabase.from("prices").select("*"),
        supabase.from("products").select("*"),
        supabase.from("supermarkets").select("*"),
        supabase.from("branches").select("*"),
        supabase.from("kioscos").select("*").eq("estado", "aprobado"),
        supabase.from("productos_kioscos").select("*").eq("estado", "aprobado")
      ]);

      for (const r of [p, pr, s, b, k, pk]) {
        if (r.error) throw r.error;
      }

      const productos = pr.data || [];
      const cadenas = s.data || [];
      const sucursales = b.data || [];
      const kioscosAprobados = k.data || [];

      setSupermercados(cadenas);

      const resultado = (p.data || []).map((precio) => {
        const prod = productos.find(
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
          name: prod?.name || "Producto sin nombre",
          brand: prod?.brand || "",
          category: prod?.category || "Otros",
          barcode: prod?.barcode || "",
          branch: sucursal?.name || "Sucursal",
          address: sucursal?.address || "",
          city: sucursal?.city || "",
          supermarket: supermercado?.name || "Comercio",
          whatsapp: ""
        };
      });

      const productosKioscos = (pk.data || []).map(x => {
        const negocio = kioscosAprobados.find(
          item => Number(item.id) === Number(x.kiosco_id)
        );

        return {
          id: "k-" + x.id,
          price: Number(x.precio),
          name: x.nombre,
          brand: x.marca || "",
          category: "Kiosco",
          supermarket: negocio?.nombre || "Kiosco",
          branch: negocio?.nombre || "Kiosco",
          address: negocio?.direccion || "",
          city: negocio?.localidad || "",
          whatsapp: negocio?.whatsapp || ""
        };
      });

      setPrecios([...resultado, ...productosKioscos]);

    } catch (e) {
      console.error(e);
      setError("Error al cargar los datos: " + e.message);
    } finally {
      setCargando(false);
    }
  }

  async function cargarCuenta(user) {
    setUsuario(user);

    if (!user) {
      setAdmin(false);
      setMisKioscos([]);
      setKiosco(null);
      setMisProductos([]);
      return;
    }

    const { data: adminData } = await supabase
      .from("administradores")
      .select("usuario_id")
      .eq("usuario_id", user.id)
      .maybeSingle();

    setAdmin(!!adminData);

    const { data: misDatos, error } = await supabase
      .from("kioscos")
      .select("*")
      .eq("propietario_id", user.id);

    if (error) {
      setMensaje("No se pudieron cargar tus kioscos: " + error.message);
      return;
    }

    setMisKioscos(misDatos || []);
    const miKiosco = (misDatos || [])[0] || null;
    setKiosco(miKiosco);

    if (miKiosco) {
      await cargarMisProductos(miKiosco.id);
    } else {
      setMisProductos([]);
    }

    if (adminData) cargarPanelAdmin();
  }

  async function cargarPanelAdmin() {
    const [k, p] = await Promise.all([
      supabase.from("kioscos").select("*").eq("estado", "pendiente"),
      supabase.from("productos_kioscos").select("*").eq("estado", "pendiente")
    ]);

    if (!k.error) setPendientes(k.data || []);
    if (!p.error) setProductosPendientes(p.data || []);
  }

  useEffect(() => {
    cargarDatos();

    supabase.auth.getSession().then(({ data }) => {
      cargarCuenta(data.session?.user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        cargarCuenta(session?.user || null);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function entrar() {
    setMensaje("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    setMensaje(
      error ? error.message : "Sesión iniciada correctamente."
    );
  }

  async function registrar() {
    setMensaje("");

    const { error } = await supabase.auth.signUp({
      email,
      password
    });

    setMensaje(
      error
        ? error.message
        : "Cuenta creada. Revisá tu correo si te solicita confirmación."
    );
  }

  async function salir() {
    await supabase.auth.signOut();
    setSeccion("inicio");
    setMensaje("Sesión cerrada.");
  }

  async function registrarKiosco(e) {
    e.preventDefault();
    setMensaje("");

    const { data, error } = await supabase
      .from("kioscos")
      .insert({
        propietario_id: usuario.id,
        ...datos,
        estado: "pendiente"
      })
      .select()
      .single();

    if (error) {
      setMensaje(error.message);
      return;
    }

    setKiosco(data);
    setMisKioscos(prev => [...prev, data]);
    setMensaje("Solicitud enviada. Esperá la aprobación del administrador.");
  }

  async function guardarWhatsApp() {
    if (!kiosco || !usuario) return;

    setMensaje("");

    const numero = String(kiosco.whatsapp || "").replace(/\D/g, "");

    if (numero.length < 10) {
      setMensaje("Ingresá un WhatsApp válido con característica.");
      return;
    }

    const { data, error } = await supabase
      .from("kioscos")
      .update({ whatsapp: numero })
      .eq("id", kiosco.id)
      .eq("propietario_id", usuario.id)
      .select()
      .single();

    if (error) {
      setMensaje("No se pudo guardar el WhatsApp: " + error.message);
      return;
    }

    setKiosco(data);

    setMisKioscos(prev =>
      prev.map(item => item.id === data.id ? data : item)
    );

    setMensaje("WhatsApp actualizado correctamente.");
    cargarDatos();
  }

  async function agregarProducto(e) {
    e.preventDefault();

    if (!kiosco || kiosco.estado !== "aprobado") {
      setMensaje("Tu kiosco debe estar aprobado antes de cargar productos.");
      return;
    }

    const { error } = await supabase
      .from("productos_kioscos")
      .insert({
        kiosco_id: kiosco.id,
        nombre: producto.nombre,
        marca: producto.marca,
        precio: Number(producto.precio),
        descripcion: producto.descripcion,
        estado: "pendiente"
      });

    setMensaje(
      error ? error.message : "Producto enviado para aprobación."
    );

    if (!error) {
      setProducto({
        nombre: "",
        marca: "",
        precio: "",
        descripcion: ""
      });

      await cargarMisProductos(kiosco.id);
    }
  }

  async function cambiarEstado(tabla, id, estado) {
    const { error } = await supabase
      .from(tabla)
      .update({ estado })
      .eq("id", id);

    if (error) {
      setMensaje(error.message);
      return;
    }

    setMensaje("Estado actualizado correctamente.");
    cargarPanelAdmin();
    cargarDatos();

    if (kiosco) cargarMisProductos(kiosco.id);
  }

  const filtrados = useMemo(() => {
    const texto = busqueda.toLowerCase();

    return precios
      .filter(p => {
        const coincide =
          `${p.name} ${p.brand} ${p.category} ${p.barcode || ""}`
            .toLowerCase()
            .includes(texto);

        const coincideComercio =
          filtro === "Todos" || p.supermarket === filtro;

        return coincide && coincideComercio;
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
          prices: []
        };
      }

      resultado[clave].prices.push(p);
    });

    return Object.values(resultado);
  }, [filtrados]);

  const campo = (nombre, valor, cambio, tipo = "text") => (
    <input
      required
      type={tipo}
      placeholder={nombre}
      value={valor}
      onChange={e => cambio(e.target.value)}
    />
  );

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
        <p>Supermercados, sucursales y kioscos.</p>
      </header>

      <section className="wrap">
        <nav style={{display:"flex",gap:8,flexWrap:"wrap",margin:"16px 0"}}>
          <button onClick={() => setSeccion("inicio")}>
            Inicio
          </button>

          <button onClick={() => setSeccion("cuenta")}>
            <UserPlus size={16}/> Mi cuenta
          </button>

          <button onClick={() => setSeccion("kiosco")}>
            <Store size={16}/> Mi kiosco
          </button>

          {admin && (
            <button onClick={() => {
              setSeccion("admin");
              cargarPanelAdmin();
            }}>
              Administración
            </button>
          )}
        </nav>

        {mensaje && <p className="empty">{mensaje}</p>}

        {seccion === "cuenta" && (
          <section className="empty">
            <h2>Cuenta de kiosquero</h2>

            {!usuario ? (
              <>
                {campo("Correo electrónico", email, setEmail, "email")}
                {campo("Contraseña", password, setPassword, "password")}

                <p>
                  <button onClick={entrar}>
                    <LogIn size={16}/> Iniciar sesión
                  </button>
                </p>

                <button onClick={registrar}>
                  <UserPlus size={16}/> Crear cuenta
                </button>
              </>
            ) : (
              <>
                <p>Sesión iniciada: {usuario.email}</p>

                <button onClick={salir}>
                  <LogOut size={16}/> Cerrar sesión
                </button>
              </>
            )}
          </section>
        )}

        {seccion === "kiosco" && (
          <section className="empty">
            <h2>Mi kiosco</h2>

            {!usuario ? (
              <p>Primero iniciá sesión o creá una cuenta.</p>
            ) : !kiosco ? (
              <form onSubmit={registrarKiosco} style={{display:"grid",gap:10}}>
                <h3>Registrar mi negocio</h3>

                {campo("Nombre del kiosco", datos.nombre, v => setDatos({...datos,nombre:v}))}
                {campo("Responsable", datos.responsable, v => setDatos({...datos,responsable:v}))}
                {campo("Dirección", datos.direccion, v => setDatos({...datos,direccion:v}))}
                {campo("Localidad", datos.localidad, v => setDatos({...datos,localidad:v}))}
                {campo("Teléfono", datos.telefono, v => setDatos({...datos,telefono:v}))}
                {campo("WhatsApp", datos.whatsapp, v => setDatos({...datos,whatsapp:v}), "tel")}
                {campo("Horario de atención", datos.horario, v => setDatos({...datos,horario:v}))}

                <button type="submit">
                  Enviar solicitud
                </button>
              </form>
            ) : (
              <>
                <h3>{kiosco.nombre}</h3>
                <p>Estado: <strong>{kiosco.estado}</strong></p>

                {kiosco.estado === "aprobado" ? (
                  <>
                    <div style={{display:"grid",gap:10,marginBottom:20}}>
                      <h3>WhatsApp para recibir pedidos</h3>

                      <input
                        type="tel"
                        placeholder="Ej.: 2996830685"
                        value={kiosco.whatsapp || ""}
                        onChange={e =>
                          setKiosco({...kiosco,whatsapp:e.target.value})
                        }
                      />

                      <button type="button" onClick={guardarWhatsApp}>
                        Guardar WhatsApp
                      </button>
                    </div>

                    <form onSubmit={agregarProducto} style={{display:"grid",gap:10}}>
                      <h3>Cargar producto</h3>

                      {campo("Nombre del producto", producto.nombre, v => setProducto({...producto,nombre:v}))}
                      {campo("Marca", producto.marca, v => setProducto({...producto,marca:v}))}
                      {campo("Precio", producto.precio, v => setProducto({...producto,precio:v}), "number")}

                      <input
                        placeholder="Descripción"
                        value={producto.descripcion}
                        onChange={e =>
                          setProducto({...producto,descripcion:e.target.value})
                        }
                      />

                      <button type="submit">
                        <Plus size={16}/> Publicar producto
                      </button>
                    </form>

                    <div style={{marginTop:24}}>
                      <h3>Mis productos</h3>

                      {misProductos.length === 0 ? (
                        <p>Todavía no cargaste productos.</p>
                      ) : (
                        misProductos.map(p => (
                          <article
                            key={p.id}
                            style={{
                              padding:12,
                              marginBottom:10,
                              border:"1px solid #ccc",
                              borderRadius:10,
                              display:"grid",
                              gap:8
                            }}
                          >
                            <strong>{p.nombre}</strong>
                            <span>{p.marca || "Sin marca"}</span>
                            <strong>{dinero(p.precio)}</strong>

                            <p>
                              Estado: <strong>{p.estado}</strong>
                            </p>

                            <button
                              type="button"
                              disabled={eliminando === p.id}
                              onClick={() => eliminarProducto(p.id)}
                              style={{
                                background:"#c62828",
                                color:"#fff",
                                padding:10,
                                border:0,
                                borderRadius:8
                              }}
                            >
                              <Trash2 size={16}/>
                              {eliminando === p.id
                                ? "Eliminando..."
                                : "Eliminar producto"}
                            </button>
                          </article>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <p>
                    Tu kiosco está pendiente de aprobación.
                    Todavía no podés publicar productos.
                  </p>
                )}
              </>
            )}
          </section>
        )}

        {seccion === "admin" && admin && (
          <section className="empty">
            <h2>Administración de Neuquén Ahorra</h2>

            <h3>Kioscos pendientes</h3>

            {pendientes.map(k => (
              <article key={k.id} style={{padding:12,borderBottom:"1px solid #ccc"}}>
                <strong>{k.nombre}</strong>
                <p>{k.direccion} · {k.localidad}</p>
                <p>{k.telefono} · {k.whatsapp}</p>

                <button onClick={() => cambiarEstado("kioscos",k.id,"aprobado")}>
                  <Check size={16}/> Aprobar
                </button>

                <button onClick={() => cambiarEstado("kioscos",k.id,"rechazado")}>
                  <X size={16}/> Rechazar
                </button>
              </article>
            ))}

            <h3>Productos pendientes</h3>

            {productosPendientes.map(p => (
              <article key={p.id} style={{padding:12,borderBottom:"1px solid #ccc"}}>
                <strong>{p.nombre}</strong>
                <p>{p.marca} · {dinero(p.precio)}</p>

                <button onClick={() => cambiarEstado("productos_kioscos",p.id,"aprobado")}>
                  <Check size={16}/> Aprobar
                </button>

                <button onClick={() => cambiarEstado("productos_kioscos",p.id,"rechazado")}>
                  <X size={16}/> Rechazar
                </button>
              </article>
            ))}
          </section>
        )}

        {seccion === "inicio" && (
          <>
            <div className="searchBox">
              <Search size={20}/>

              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar producto..."
              />
            </div>

            <div className="filters">
              <Store size={18}/>

              <select
                value={filtro}
                onChange={e => setFiltro(e.target.value)}
              >
                <option value="Todos">Todos los comercios</option>

                {supermercados.map(s => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>

              <button onClick={cargarDatos} disabled={cargando}>
                <RefreshCw size={17}/> Actualizar
              </button>
            </div>

            <div className="sectionTitle">
              <div>
                <span>COMPARADOR DE PRECIOS</span>
                <h2>Productos disponibles</h2>
              </div>

              <Tag size={26}/>
            </div>

            {cargando && <p>Cargando información...</p>}

            {error && <div className="empty">{error}</div>}

            {!cargando && !error && grupos.length === 0 && (
              <div className="empty">
                <ShoppingBasket size={38}/>
                <h3>Todavía no hay precios publicados</h3>
                <p>Los productos aparecerán cuando se carguen precios.</p>
              </div>
            )}

            <div className="offerGrid">
              {grupos.map((p,i) => {
                const ordenados = [...p.prices].sort(
                  (a,b) => a.price-b.price
                );

                const diferencia =
                  ordenados[ordenados.length - 1].price -
                  ordenados[0].price;

                return (
                  <article className="offerCard" key={i}>
                    <div className="productVisual">
                      <ShoppingBasket size={38}/>
                      <span>{p.category}</span>
                    </div>

                    <div className="offerInfo">
                      <h3>{p.name}</h3>
                      <p className="muted">{p.brand}</p>

                      {ordenados.map(x => (
                        <div className="priceRow" key={x.id}>
                          <div>
                            <strong>{x.supermarket}</strong>

                            <p className="muted">
                              <MapPin size={13}/> {x.branch} · {x.address} {x.city}
                            </p>
                          </div>

                          <strong className="price">
                            {dinero(x.price)}
                          </strong>

                          {x.category === "Kiosco" && x.whatsapp && (
                            <div style={{display:"grid",gap:8,width:"100%"}}>
                              <select
                                value={medioPago}
                                onChange={e => setMedioPago(e.target.value)}
                              >
                                <option value="Efectivo">Efectivo</option>
                                <option value="Mercado Pago">Mercado Pago</option>
                                <option value="Tarjeta de débito">Tarjeta de débito</option>
                                <option value="Tarjeta de crédito">Tarjeta de crédito</option>
                                <option value="Transferencia bancaria">Transferencia bancaria</option>
                              </select>

                              <a
                                href={enlaceWhatsApp(x.whatsapp, x.name, medioPago)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="buyWhatsApp"
                              >
                                Comprar por WhatsApp
                              </a>
                            </div>
                          )}
                        </div>
                      ))}

                      {ordenados.length > 1 && (
                        <p className="saving">
                          <ArrowUpDown size={15}/> Diferencia: {dinero(diferencia)}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      <footer>
        <p>© 2026 Neuquén Ahorra · Proyecto independiente</p>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
