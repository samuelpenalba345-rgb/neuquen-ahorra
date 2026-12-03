
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search, MapPin, ShieldCheck, Store, Plus, Trash2,
  Tag, ShoppingBasket, Menu, X, Megaphone, ArrowUpDown,
  Trophy
} from "lucide-react";
import "./style.css";

const initialOffers = [
  {id:1,name:"Aceite de girasol 900 ml",brand:"Cocinero",category:"Almacén",store:"Comercio adherido (demo)",price:0,oldPrice:0,detail:"Oferta de ejemplo",valid:"Sin vigencia confirmada",verified:false},
  {id:2,name:"Leche larga vida 1 L",brand:"La Serenísima",category:"Lácteos",store:"Comercio adherido (demo)",price:0,oldPrice:0,detail:"Oferta de ejemplo",valid:"Sin vigencia confirmada",verified:false},
  {id:3,name:"Arroz 1 kg",brand:"Marca a confirmar",category:"Almacén",store:"Comercio adherido (demo)",price:0,oldPrice:0,detail:"Oferta de ejemplo",valid:"Sin vigencia confirmada",verified:false}
];

const categories = [
  "Todas","Almacén","Lácteos","Carnes","Bebidas",
  "Limpieza","Perfumería","Congelados","Verdulería"
];

const supermarketChains = [
  {name:"La Anónima",address:"Alte. Brown 140 y Av. San Juan 51"},
  {name:"Cooperativa Obrera",address:"El Chocón 644"},
  {name:"Carrefour",address:"Olascoaga 350 y Antártida Argentina 3600"},
  {name:"Coto",address:"Av. Dr. Ramón 382"},
  {name:"ChangoMás",address:"Belgrano 2735"},
  {name:"Hiper ChangoMás",address:"Ruta 22 y A. Perticone 1255"},
  {name:"Jumbo",address:"Juan Julián Lastra 2400"},
  {name:"Vea",address:"Manuel Láinez 115"}
];

const money = n =>
  n > 0
    ? n.toLocaleString("es-AR",{
        style:"currency",
        currency:"ARS",
        maximumFractionDigits:0
      })
    : "Sin precio";

function App(){
  const [offers,setOffers] = useState(()=>{
    try {
      return JSON.parse(localStorage.getItem("na-offers")) || initialOffers;
    } catch {
      return initialOffers;
    }
  });

  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("Todas");
  const [store,setStore] = useState("Todos");
  const [sort,setSort] = useState("recent");
  const [admin,setAdmin] = useState(false);
  const [showForm,setShowForm] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);

  const [form,setForm] = useState({
    name:"",
    brand:"",
    category:"Almacén",
    store:"",
    price:"",
    oldPrice:"",
    detail:"",
    valid:""
  });

  const [notice,setNotice] = useState("");

  const stores = [
    "Todos",
    ...supermarketChains.map(s=>s.name),
    ...new Set(
      offers
        .map(o=>o.store)
        .filter(s=>!supermarketChains.some(c=>c.name===s))
    )
  ];

  const filtered = useMemo(()=>{
    let list=offers.filter(o=>
      (category==="Todas" || o.category===category) &&
      (store==="Todos" || o.store===store) &&
      (`${o.name} ${o.brand} ${o.store}`.toLowerCase().includes(query.toLowerCase()))
    );

    if(sort==="price"){
      list=[...list].sort((a,b)=>(a.price||Infinity)-(b.price||Infinity));
    }

    if(sort==="name"){
      list=[...list].sort((a,b)=>a.name.localeCompare(b.name));
    }

    return list;
  },[offers,query,category,store,sort]);

  // Agrupar los productos para comparar sus precios
  const comparisonProducts = useMemo(()=>{
    const groups={};

    offers.forEach(o=>{
      if(!o.name || Number(o.price)<=0) return;

      const key=o.name.trim().toLowerCase();

      if(!groups[key]){
        groups[key]={
          name:o.name.trim(),
          offers:[]
        };
      }

      groups[key].offers.push(o);
    });

    return Object.values(groups).map(product=>{
      const prices=supermarketChains.map(chain=>{
        const matches=product.offers
          .filter(o=>o.store===chain.name && Number(o.price)>0)
          .sort((a,b)=>Number(a.price)-Number(b.price));

        return {
          store:chain.name,
          price:matches.length ? Number(matches[0].price) : null,
          offer:matches[0] || null
        };
      });

      const available=prices.filter(p=>p.price!==null);
      const cheapest=available.length
        ? Math.min(...available.map(p=>p.price))
        : null;

      const highest=available.length
        ? Math.max(...available.map(p=>p.price))
        : null;

      return {
        name:product.name,
        prices,
        cheapest,
        savings:available.length>1 ? highest-cheapest : 0,
        available:available.length
      };
    }).sort((a,b)=>a.name.localeCompare(b.name));
  },[offers]);

  function save(next){
    setOffers(next);
    localStorage.setItem("na-offers",JSON.stringify(next));
  }

  function addOffer(e){
    e.preventDefault();

    if(!form.name.trim() || !form.store.trim() || Number(form.price)<=0){
      setNotice("Completá producto, comercio y un precio mayor que cero.");
      return;
    }

    const item={
      ...form,
      id:Date.now(),
      price:Number(form.price),
      oldPrice:Number(form.oldPrice)||0,
      verified:false,
      valid:form.valid||"Vigencia a confirmar"
    };

    save([item,...offers]);

    setForm({
      name:"",
      brand:"",
      category:"Almacén",
      store:"",
      price:"",
      oldPrice:"",
      detail:"",
      valid:""
    });

    setShowForm(false);
    setNotice("Oferta cargada. Queda pendiente de verificación.");
  }

  function removeOffer(id){
    save(offers.filter(o=>o.id!==id));
  }

  return <div className="app">

    <header className="topbar">
      <div className="wrap nav">
        <a className="brand" href="#">
          <span className="brandIcon"><ShoppingBasket size={25}/></span>
          <span>NEUQUÉN <b>AHORRA</b><small>PRECIOS CLAROS, COMPRAS INTELIGENTES</small></span>
        </a>

        <div className="navLinks">
          <a href="#ofertas">Ofertas</a>
          <a href="#supermercados">Supermercados</a>
          <a href="#comparador">Comparar precios</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#comercios">Para comercios</a>
        </div>

        <button className="adminBtn" onClick={()=>setAdmin(!admin)}>
          {admin?"Cerrar panel":"Panel de gestión"}
        </button>

        <button className="menuBtn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Menú">
          {mobileMenu?<X/>:<Menu/>}
        </button>
      </div>

      {mobileMenu&&<div className="mobileLinks">
        <a href="#ofertas" onClick={()=>setMobileMenu(false)}>Ofertas</a>
        <a href="#supermercados" onClick={()=>setMobileMenu(false)}>Supermercados</a>
        <a href="#comparador" onClick={()=>setMobileMenu(false)}>Comparar precios</a>
        <a href="#como-funciona" onClick={()=>setMobileMenu(false)}>Cómo funciona</a>
        <a href="#comercios" onClick={()=>setMobileMenu(false)}>Para comercios</a>
      </div>}
    </header>

    <main>

      <section className="hero">
        <div className="wrap heroGrid">
          <div>
            <div className="eyebrow"><MapPin size={15}/> NEUQUÉN CAPITAL</div>
            <h1>Tu compra más inteligente <em>empieza acá.</em></h1>
            <p>Compará precios, descubrí promociones y encontrá oportunidades en supermercados y comercios de Neuquén.</p>
            <a className="primary" href="#comparador">Comparar precios <span>→</span></a>
            <div className="trust"><ShieldCheck size={17}/> Precios con fuente y vigencia identificadas</div>
          </div>

          <div className="heroArt">
            <div className="circle"></div>
            <div className="basket"><ShoppingBasket size={100}/></div>
            <div className="floatCard">
              <Tag size={18}/>
              <span><b>Ahorrá en cada compra</b><small>Compará antes de elegir</small></span>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap stats">
        <div><b>{offers.length}</b><span>ofertas cargadas</span></div>
        <div><b>8</b><span>supermercados incluidos</span></div>
        <div><b>Gratis</b><span>para quienes buscan ofertas</span></div>
      </section>

      <section className="wrap supermarkets" id="supermercados">
        <div className="sectionTitle">
          <div>
            <span className="eyebrow">COMERCIOS DE LA CIUDAD</span>
            <h2>Supermercados de Neuquén</h2>
            <p>Los comercios incluidos en nuestro comparador.</p>
          </div>
        </div>

        <div className="supermarketGrid">
          {supermarketChains.map(s=>(
            <article className="supermarketCard" key={s.name}>
              <div className="supermarketIcon"><Store size={22}/></div>
              <div>
                <h3>{s.name}</h3>
                <p>{s.address}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="disclaimer">Las direcciones son referencias iniciales y deben confirmarse antes de publicar información de sucursales.</p>
      </section>

      <section className="wrap comparison" id="comparador">
        <div className="sectionTitle">
          <div>
            <span className="eyebrow">COMPARADOR DE PRECIOS</span>
            <h2>¿Dónde conviene comprar?</h2>
            <p>Compará el mismo producto entre los ocho supermercados.</p>
          </div>
          <span className="live"><i></i> Comparación disponible</span>
        </div>

        {comparisonProducts.length===0 ? (
          <div className="empty">
            <ShoppingBasket size={34}/>
            <h3>Todavía no hay precios para comparar</h3>
            <p>Cuando cargues un producto en dos o más supermercados, aparecerá acá.</p>
          </div>
        ) : (
          <div className="comparisonGrid">
            {comparisonProducts.map(product=>(
              <article className="comparisonCard" key={product.name}>
                <div className="comparisonHeading">
                  <div>
                    <span className="eyebrow">PRODUCTO</span>
                    <h3>{product.name}</h3>
                  </div>
                  {product.available>0&&<span className="comparisonCount">{product.available}/8 precios</span>}
                </div>

                <div className="comparisonRows">
                  {product.prices.map(item=>(
                    <div className="comparisonRow" key={item.store}>
                      <span>{item.store}</span>
                      {item.price!==null ? (
                        <strong className={item.price===product.cheapest?"bestPrice":""}>
                          {money(item.price)}
                          {item.price===product.cheapest&&<span className="bestLabel"> Más barato</span>}
                        </strong>
                      ) : (
                        <span className="noPrice">Sin precio cargado</span>
                      )}
                    </div>
                  ))}
                </div>

                {product.available>1&&(
                  <div className="savings">
                    <Trophy size={18}/>
                    <span>
                      Diferencia entre el precio más alto y el más bajo:
                      <b> {money(product.savings)}</b>
                    </span>
                  </div>
                )}

                {product.available===1&&(
                  <p className="comparisonNote">Faltan precios de otros supermercados para calcular una diferencia.</p>
                )}
              </article>
            ))}
          </div>
        )}

        <p className="disclaimer">La comparación utiliza los precios cargados en la aplicación. Verificá sucursal, fecha y condiciones antes de comprar.</p>
      </section>

      {admin&&<section className="wrap adminPanel">
        <div className="adminHead">
          <div>
            <span className="eyebrow">ADMINISTRACIÓN</span>
            <h2>Gestión de ofertas</h2>
            <p>Esta versión guarda los datos en este navegador. Para compartir ofertas entre usuarios hace falta conectar una base de datos y autenticación.</p>
          </div>
          <button className="primary" onClick={()=>setShowForm(!showForm)}>
            <Plus size={17}/> Nueva oferta
          </button>
        </div>

        {showForm&&<form className="offerForm" onSubmit={addOffer}>
          <label>Producto
            <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ej. Yerba mate 1 kg" required/>
          </label>

          <label>Marca
            <input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="Marca"/>
          </label>

          <label>Categoría
            <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
              {categories.slice(1).map(c=><option key={c}>{c}</option>)}
            </select>
          </label>

          <label>Comercio
            <select value={form.store} onChange={e=>setForm({...form,store:e.target.value})} required>
              <option value="">Elegí un supermercado</option>
              {supermarketChains.map(s=><option key={s.name} value={s.name}>{s.name}</option>)}
            </select>
          </label>

          <label>Precio actual (ARS)
            <input type="number" min="1" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required/>
          </label>

          <label>Precio anterior (ARS)
            <input type="number" min="0" value={form.oldPrice} onChange={e=>setForm({...form,oldPrice:e.target.value})}/>
          </label>

          <label>Vigencia
            <input value={form.valid} onChange={e=>setForm({...form,valid:e.target.value})} placeholder="Ej. Hasta el 15/12/2026"/>
          </label>

          <label className="wide">Condiciones / fuente
            <input value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})} placeholder="URL del folleto, sucursal, condiciones, etc."/>
          </label>

          <div className="wide formActions">
            <button className="primary">Guardar oferta</button>
            <button type="button" className="secondary" onClick={()=>setShowForm(false)}>Cancelar</button>
          </div>
        </form>}

        {notice&&<p className="notice">{notice}</p>}

        <div className="adminList">
          {offers.map(o=>(
            <div key={o.id}>
              <span>{o.name} · {o.store}</span>
              <button className="iconBtn" onClick={()=>removeOffer(o.id)} title="Eliminar">
                <Trash2 size={17}/>
              </button>
            </div>
          ))}
        </div>
      </section>}

      <section className="wrap offers" id="ofertas">
        <div className="sectionTitle">
          <div>
            <span className="eyebrow">OPORTUNIDADES LOCALES</span>
            <h2>Ofertas para descubrir</h2>
            <p>Buscá productos y compará las publicaciones disponibles.</p>
          </div>
          <span className="live"><i></i> Catálogo inicial</span>
        </div>

        <div className="searchBox">
          <Search/>
          <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="¿Qué estás buscando hoy? Ej. aceite, leche, arroz..."/>
          <button aria-label="Buscar"><Search size={19}/></button>
        </div>

        <div className="filters">
          <div className="catList">
            {categories.map(c=>(
              <button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>
            ))}
          </div>

          <div className="selects">
            <label><Store size={16}/>
              <select value={store} onChange={e=>setStore(e.target.value)}>
                {stores.map(s=><option key={s}>{s}</option>)}
              </select>
            </label>

            <label><ArrowUpDown size={16}/>
              <select value={sort} onChange={e=>setSort(e.target.value)}>
                <option value="recent">Más recientes</option>
                <option value="price">Menor precio primero</option>
                <option value="name">Nombre</option>
              </select>
            </label>
          </div>
        </div>

        {filtered.length ? (
          <div className="offerGrid">
            {filtered.map(o=>(
              <article className="offerCard" key={o.id}>
                <div className="productVisual">
                  <ShoppingBasket size={42}/>
                  <span>{o.category}</span>
                </div>
                <div className="offerInfo">
                  <div className="storeName"><Store size={14}/>{o.store}</div>
                  <h3>{o.name}</h3>
                  <p className="muted">{o.brand||"Marca no especificada"}</p>
                  <div className="price">{money(o.price)}</div>
                  {o.oldPrice>o.price&&<div className="oldPrice">{money(o.oldPrice)}</div>}
                  <div className="valid">{o.verified?"✓ Precio verificado":"○ Pendiente de verificación"} · {o.valid}</div>
                  <p className="detail">{o.detail}</p>
                  {admin&&<button className="deleteLink" onClick={()=>removeOffer(o.id)}><Trash2 size={14}/> Eliminar</button>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <Search size={30}/>
            <h3>No encontramos resultados</h3>
            <p>Probá con otro producto o categoría.</p>
          </div>
        )}

        <p className="disclaimer">Importante: las publicaciones de ejemplo no son ofertas vigentes. Los precios reales deben ser cargados desde fuentes autorizadas y verificados por comercio, sucursal y fecha.</p>
      </section>

      <section className="how" id="como-funciona">
        <div className="wrap">
          <span className="eyebrow">SIMPLE Y TRANSPARENTE</span>
          <h2>Ahorrar debería ser fácil.</h2>
          <div className="steps">
            <div><span>01</span><Search/><h3>Buscá</h3><p>Encontrá el producto que necesitás.</p></div>
            <div><span>02</span><ArrowUpDown/><h3>Compará</h3><p>Revisá precios, comercios y condiciones.</p></div>
            <div><span>03</span><MapPin/><h3>Elegí</h3><p>Consultá la sucursal y la vigencia antes de comprar.</p></div>
          </div>
        </div>
      </section>

      <section className="wrap merchants" id="comercios">
        <div>
          <span className="eyebrow">PARA SUPERMERCADOS Y NEGOCIOS</span>
          <h2>¿Tenés un comercio?</h2>
          <p>Sumá tus promociones a Neuquén Ahorra y llegá a personas que están buscando dónde comprar.</p>
          <a className="primary" href="mailto:comercios@neuquenahorra.com?subject=Quiero%20sumar%20mi%20comercio">Quiero anunciar mi comercio <span>→</span></a>
        </div>
        <div className="merchantIcon"><Megaphone size={66}/></div>
      </section>

    </main>

    <footer>
      <div className="wrap foot">
        <a className="brand light" href="#">
          <span className="brandIcon"><ShoppingBasket/></span>
          <span>NEUQUÉN <b>AHORRA</b><small>COMPRAR MEJOR, AHORRAR MÁS.</small></span>
        </a>
        <span>© 2026 Neuquén Ahorra · Proyecto independiente</span>
        <span>Los precios pueden variar por sucursal y condiciones.</span>
      </div>
    </footer>

  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);
