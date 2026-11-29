import { useCallback, useEffect, useState } from "react";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const apiEndpoint = (path, localUrl) => API_BASE_URL === "same-origin"
  ? path
  : API_BASE_URL
    ? `${API_BASE_URL}${path}`
    : localUrl;
const CATALOG_URL = apiEndpoint("/products", import.meta.env.VITE_CATALOG_URL || "http://localhost:8001/products");
const ORDERS_URL = apiEndpoint("/orders", import.meta.env.VITE_ORDERS_URL || "http://localhost:8002/orders");
const INVENTORY_URL = apiEndpoint("/inventory", import.meta.env.VITE_INVENTORY_URL || "http://localhost:8003/inventory");
const money = (cents) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState({});
  const [quantities, setQuantities] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [productRows, orderRows, inventoryRows] = await Promise.all([
        getJson(CATALOG_URL),
        getJson(ORDERS_URL),
        getJson(INVENTORY_URL),
      ]);
      setProducts(productRows);
      setOrders(orderRows);
      setInventory(Object.fromEntries(inventoryRows.map((row) => [row.product_id, row.available])));
      setError("");
    } catch (requestError) {
      setError(`${requestError.message}. Make sure the local APIs are running.`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 2500);
    return () => window.clearInterval(timer);
  }, [refresh]);

  async function placeOrder(product) {
    const quantity = Number(quantities[product.id] || 1);
    setBusy(product.id);
    setError("");
    try {
      const response = await fetch(`${ORDERS_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ product_id: product.id, quantity }] }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Order could not be placed");
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Field Supply home">
          <span className="brand-mark">F</span><span>FIELD<span className="brand-light">SUPPLY</span></span>
        </a>
        <div className="topbar-note"><span className="status-dot" /> LIVE ORDER DESK</div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">THE EVERYDAY OUTDOOR KIT</p>
          <h1>Ready for the<br /><em>long way home.</em></h1>
          <p className="hero-description">Good gear for the paths, plans, and little detours that make a day yours.</p>
          <a className="text-link" href="#shop">Explore the collection <span aria-hidden="true">↘</span></a>
        </div>
        <div className="hero-art" aria-label="Illustration of a mountain trail" role="img">
          <div className="sun" />
          <div className="mountain mountain-back" />
          <div className="mountain mountain-front" />
          <div className="trail-line" />
          <div className="hero-stamp">GO<br />OUT<br /><span>↗</span></div>
          <span className="hero-art-caption">FIELD NOTES · VOL. 01</span>
        </div>
      </section>

      <section className="shop-section" id="shop">
        <div className="section-heading">
          <div><p className="eyebrow">PACK LIGHT. GO FAR.</p><h2>Built for outside.</h2></div>
          <span className="item-count">{products.length.toString().padStart(2, "0")} PIECES</span>
        </div>
        {error && <div className="notice" role="status">{error}</div>}
        {loading ? <div className="loading">Getting the shelves ready…</div> : (
          <div className="product-grid">
            {products.map((product, index) => (
              <article className="product-card" key={product.id}>
                <div className={`product-art product-art-${index + 1}`}>
                  <span className="product-number">0{index + 1}</span>
                  <span className={`product-shape product-shape-${index + 1}`} />
                  <span className="product-category">FIELD ESSENTIALS</span>
                </div>
                <div className="product-info">
                  <div><h3>{product.name}</h3><p>{product.description}</p></div>
                  <span className="price">{money(product.price_cents)}</span>
                </div>
                <div className="buy-row">
                  <label className="quantity-label" htmlFor={`qty-${product.id}`}>QTY
                    <select id={`qty-${product.id}`} value={quantities[product.id] || 1} onChange={(event) => setQuantities({ ...quantities, [product.id]: event.target.value })}>
                      {[1, 2, 3, 4, 5].map((number) => <option key={number}>{number}</option>)}
                    </select>
                  </label>
                  <button className="add-button" disabled={busy === product.id || inventory[product.id] === 0} onClick={() => placeOrder(product)}>
                    {inventory[product.id] === 0 ? "SOLD OUT" : busy === product.id ? "ADDING…" : "ADD TO PACK"}<span aria-hidden="true">↗</span>
                  </button>
                </div>
                <p className="stock-note">{inventory[product.id] ?? "—"} available</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="orders-section">
        <div className="section-heading orders-heading">
          <div><p className="eyebrow">YOUR LATEST ACTIVITY</p><h2>Order trail.</h2></div>
          <span className="item-count">LIVE UPDATES</span>
        </div>
        {orders.length === 0 ? <p className="empty-state">Your first order will show up here.</p> : (
          <div className="orders-list">
            {orders.map((order) => (
              <article className="order-row" key={order.id}>
                <div className="order-icon">↗</div>
                <div className="order-detail"><strong>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(", ")}</strong><span>{new Date(order.created_at).toLocaleString()}</span></div>
                <span className={`order-status status-${order.status}`}>{order.status}</span>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer><span>FIELD SUPPLY CO.</span><span>MADE FOR THE IN-BETWEEN</span><span>ONLINE FIELD SHOP · 2026</span></footer>
    </main>
  );
}
