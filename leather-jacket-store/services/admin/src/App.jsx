import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const API_ORIGIN = API.replace(/\/api\/?$/, '');
const links = ['Overview', 'Products', 'Categories', 'Orders', 'Password'];

async function request(path, options = {}) {
  const token = localStorage.getItem('admin-token');
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed. Is the API running?');
  return data;
}

function Login({ onLogin }) {
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setError('');
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await request('/admin/login', { method: 'POST', body: JSON.stringify(form) });
      localStorage.setItem('admin-token', result.token);
      onLogin();
    } catch (problem) { setError(problem.message); }
  }
  return <main className="login-page"><div className="brand">HIDE <i>&</i> HERITAGE <small>STORE STUDIO</small></div><section className="login-box"><p className="kicker">ADMINISTRATION</p><h1>Welcome back.</h1><p>Sign in to manage the collection.</p>{error && <div className="error">{error}</div>}<form onSubmit={submit}><label>Email<input name="email" type="email" required autoComplete="username" /></label><label>Password<input name="password" type="password" required autoComplete="current-password" /></label><button className="primary">Sign in</button></form><a href={API_ORIGIN}>← Storefront</a></section></main>;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('admin-token'));
  const [page, setPage] = useState('Overview');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState('');

  async function load() {
    setError('');
    try {
      if (page === 'Overview') setDashboard(await request('/admin/dashboard'));
      if (page === 'Products') {
        const [products, cats] = await Promise.all([request('/admin/products'), request('/admin/categories')]);
        setData(products); setCategories(cats);
      }
      if (page === 'Categories') setData(await request('/admin/categories'));
      if (page === 'Orders') setData(await request('/admin/orders'));
    } catch (problem) { setError(problem.message); }
  }
  useEffect(() => { if (token) load(); }, [token, page]);

  async function run(action, success) {
    setError(''); setNotice(''); setBusy(true);
    try { await action(); setNotice(success); setEditing(''); await load(); }
    catch (problem) { setError(problem.message); }
    finally { setBusy(false); }
  }

  function saveProduct(event, id) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    form.price = Number(form.price); form.stock = Number(form.stock); form.featured = form.featured === 'on';
    run(() => request(id ? `/admin/products/${id}` : '/admin/products', { method: id ? 'PUT' : 'POST', body: JSON.stringify(form) }), id ? 'Product updated.' : 'Product created.');
  }
  function saveCategory(event, id) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    run(() => request(id ? `/admin/categories/${id}` : '/admin/categories', { method: id ? 'PUT' : 'POST', body: JSON.stringify(form) }), id ? 'Category updated.' : 'Category created.');
  }
  function logout() { localStorage.removeItem('admin-token'); setToken(''); }

  if (!token) return <Login onLogin={() => setToken(localStorage.getItem('admin-token'))} />;
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="/">HIDE <i>&</i> HERITAGE <small>STORE STUDIO</small></a><div className="top-actions"><a href={API_ORIGIN} target="_blank" rel="noreferrer">View storefront ↗</a><button onClick={logout}>Sign out</button></div></header>
    <div className="workspace">
      <aside className="sidebar"><span>WORKSPACE</span>{links.map((item) => <button className={page === item ? 'selected' : ''} key={item} onClick={() => { setPage(item); setNotice(''); setEditing(''); }}>{item}</button>)}</aside>
      <main className="content"><p className="kicker">HIDE & HERITAGE / {page.toUpperCase()}</p><h1>{page}</h1><p className="subtitle">{page === 'Overview' ? 'A quick look at what is happening in your store.' : `Manage your store ${page.toLowerCase()}.`}</p>
        {notice && <div className="success">{notice}</div>}{error && <div className="error">{error}</div>}
        {page === 'Overview' && <section className="stats">{dashboard ? Object.entries({ Products: dashboard.products, Categories: dashboard.categories, Orders: dashboard.orders, Customers: dashboard.customers }).map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>) : <p>Loading store summary…</p>}</section>}
        {page === 'Products' && <>
          <section className="panel"><h2>Add a product</h2><ProductForm categories={categories} onSave={(event) => saveProduct(event, '')} /></section>
          <section className="panel"><h2>Collection <small>{data.length} products</small></h2><div className="records">{data.map((item) => <article className="record" key={item._id}>{editing === item._id ? <ProductForm product={item} categories={categories} onSave={(event) => saveProduct(event, item._id)} onCancel={() => setEditing('')} /> : <><img src={`${API_ORIGIN}${item.image}`} alt="" /><div className="record-info"><strong>{item.name}</strong><span>{item.category?.name || 'Uncategorised'} · ${Number(item.price).toFixed(2)} · stock {item.stock}</span></div><span className="badge">{item.featured ? 'Featured' : 'Standard'}</span><button className="small-button" onClick={() => setEditing(item._id)}>Edit</button><button className="small-button danger" onClick={() => window.confirm(`Delete ${item.name}?`) && run(() => request(`/admin/products/${item._id}`, { method: 'DELETE' }), 'Product deleted.')}>Delete</button></>}</article>)}</div></section>
        </>}
        {page === 'Categories' && <>
          <section className="panel"><h2>Add a category</h2><CategoryForm onSave={(event) => saveCategory(event, '')} /></section>
          <section className="panel"><h2>Categories</h2><div className="records">{data.map((item) => <article className="record" key={item._id}>{editing === item._id ? <CategoryForm category={item} onSave={(event) => saveCategory(event, item._id)} onCancel={() => setEditing('')} /> : <><div className="record-info"><strong>{item.name}</strong><span>{item.slug} · {item.description}</span></div><button className="small-button" onClick={() => setEditing(item._id)}>Edit</button><button className="small-button danger" onClick={() => run(() => request(`/admin/categories/${item._id}`, { method: 'DELETE' }), 'Category deleted.')}>Delete</button></>}</article>)}</div></section>
        </>}
        {page === 'Orders' && <section className="panel"><h2>Customer orders</h2><div className="records">{data.map((order) => <article className="order-record" key={order._id}><div><strong>#{order._id.slice(-6).toUpperCase()} · {order.customer?.name || 'Customer'}</strong><span>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</span><span>{order.customer?.email} · {order.shippingAddress}</span></div><strong>${order.total.toFixed(2)}</strong><form onSubmit={(event) => { event.preventDefault(); const status = new FormData(event.currentTarget).get('status'); run(() => request(`/admin/orders/${order._id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }), 'Order status updated.'); }}><select name="status" defaultValue={order.status}>{['Pending','Processing','Shipped','Delivered','Cancelled'].map((status) => <option key={status}>{status}</option>)}</select><button className="small-button">Save</button></form></article>)}</div></section>}
        {page === 'Password' && <section className="panel password-panel"><h2>Update admin password</h2><form onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); run(() => request('/admin/auth/password', { method: 'PATCH', body: JSON.stringify(values) }), 'Password updated.'); event.currentTarget.reset(); }}><label>Current password<input name="currentPassword" type="password" required /></label><label>New password (at least 8 characters)<input name="newPassword" type="password" minLength="8" required /></label><button disabled={busy} className="primary">Update password</button></form></section>}
        {busy && <p className="saving">Saving…</p>}
      </main>
    </div>
  </div>;
}

function ProductForm({ product = {}, categories, onSave, onCancel }) {
  return <form className="data-form" onSubmit={onSave}>
    <label>Name<input name="name" defaultValue={product.name || ''} required maxLength="120" /></label>
    <label>Category<select name="category" defaultValue={product.category?._id || product.category || ''} required><option value="">Choose category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label>
    <label>Price<input name="price" type="number" min="0" step="0.01" defaultValue={product.price ?? ''} required /></label>
    <label>Stock<input name="stock" type="number" min="0" defaultValue={product.stock ?? 10} /></label>
    <label className="wide">Description<textarea name="description" defaultValue={product.description || ''} required maxLength="3000" /></label>
    <label>Local image path<input name="image" defaultValue={product.image || '/images/jacket-placeholder.svg'} /><small>Upload images in EJS Products, or use a local public path.</small></label>
    <label className="check"><input name="featured" type="checkbox" defaultChecked={Boolean(product.featured)} /> Featured on storefront</label>
    <div className="form-actions"><button className="primary">Save product</button>{onCancel && <button type="button" className="small-button" onClick={onCancel}>Cancel</button>}</div>
  </form>;
}

function CategoryForm({ category = {}, onSave, onCancel }) {
  return <form className="data-form category-form" onSubmit={onSave}><label>Name<input name="name" defaultValue={category.name || ''} required maxLength="60" /></label><label>Description<input name="description" defaultValue={category.description || ''} maxLength="240" /></label><div className="form-actions"><button className="primary">Save category</button>{onCancel && <button type="button" className="small-button" onClick={onCancel}>Cancel</button>}</div></form>;
}

export default App;
