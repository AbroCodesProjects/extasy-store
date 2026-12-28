import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, mediaUrl } from '../lib/api';
import { Plus, Trash2, Package, Users, ShoppingCart, DollarSign, Upload, X, Pencil } from 'lucide-react';
import { formatNaira } from '../lib/format';

type Tab = 'overview' | 'products' | 'add' | 'orders' | 'users';
type ProductColor = { id?: number; name: string; hex: string };

const POPULAR_COLORS: ProductColor[] = [
  { name: 'Black', hex: '#111111' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Charcoal', hex: '#36454F' },
  { name: 'Grey', hex: '#808080' },
  { name: 'Navy', hex: '#000080' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Burgundy', hex: '#800020' },
  { name: 'Green', hex: '#15803D' },
  { name: 'Olive', hex: '#808000' },
  { name: 'Beige', hex: '#D6C2A1' },
  { name: 'Brown', hex: '#78350F' },
  { name: 'Pink', hex: '#EC4899' },
  { name: 'Yellow', hex: '#FACC15' },
];

export function Admin() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [stats, setStats] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: '',
    price: '',
    category: 'tees',
    shortDescription: '',
    description: '',
    fabric: '',
    care: '',
    fitNotes: '',
    isNew: false,
    isFeatured: false,
    sizes: ['S', 'M', 'L', 'XL'] as string[],
  });
  const [colors, setColors] = useState<ProductColor[]>([{ name: 'Black', hex: '#111111' }]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileColorMap, setFileColorMap] = useState<(number | null)[]>([]);
  const [replaceImages, setReplaceImages] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    loadStats();
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === 'products') loadProducts();
    if (tab === 'orders') loadOrders();
    if (tab === 'users') loadUsers();
  }, [tab, isAdmin]);

  async function loadStats() {
    try {
      setStats(await api.getStats());
    } catch (e: any) {
      setErr(e.message);
    }
  }
  async function loadProducts() {
    try {
      setProducts(await api.adminGetAll());
    } catch (e: any) {
      setErr(e.message);
    }
  }
  async function loadOrders() {
    try {
      setOrders(await api.getOrders());
    } catch (e: any) {
      setErr(e.message);
    }
  }
  async function loadUsers() {
    try {
      setUsers(await api.getUsers());
    } catch (e: any) {
      setErr(e.message);
    }
  }

  if (authLoading) return <div className="p-20 text-center">Loading…</div>;
  if (!user || !isAdmin) return <Navigate to="/login" state={{ from: '/admin' }} replace />;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected]);
    setFileColorMap((prev) => [...prev, ...selected.map(() => null)]);
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setFileColorMap((prev) => prev.filter((_, i) => i !== idx));
  };

  const addColor = () => setColors((prev) => [...prev, { name: '', hex: '#888888' }]);
  const addPopularColor = (color: ProductColor) => {
    setColors((prev) =>
      prev.some((existing) => existing.name.toLowerCase() === color.name.toLowerCase())
        ? prev
        : [...prev, color]
    );
  };
  const updateColor = (i: number, field: 'name' | 'hex', val: string) => {
    setColors((prev) => prev.map((c, idx) => (idx === i ? { ...c, [field]: val } : c)));
  };
  const removeColor = (i: number) => {
    if (colors.length <= 1) return;
    setColors((prev) => prev.filter((_, idx) => idx !== i));
  };

  const startNewProduct = () => {
    setEditingProductId(null);
    setMsg('');
    setErr('');
    setForm({
      name: '',
      price: '',
      category: 'tees',
      shortDescription: '',
      description: '',
      fabric: '',
      care: '',
      fitNotes: '',
      isNew: false,
      isFeatured: false,
      sizes: ['S', 'M', 'L', 'XL'],
    });
    setColors([{ name: 'Black', hex: '#111111' }]);
    setFiles([]);
    setFileColorMap([]);
    setReplaceImages(false);
    setTab('add');
  };

  const startEditProduct = (product: any) => {
    setEditingProductId(Number(product.id));
    setForm({
      name: product.name || '',
      price: String(product.price ?? ''),
      category: product.category || 'tees',
      shortDescription: product.short_description || product.shortDescription || '',
      description: product.description || '',
      fabric: product.fabric || '',
      care: product.care || '',
      fitNotes: product.fit_notes || product.fitNotes || '',
      isNew: !!product.is_new || !!product.isNew,
      isFeatured: !!product.is_featured || !!product.isFeatured,
      sizes: product.sizes?.length ? [...product.sizes] : ['S', 'M', 'L', 'XL'],
    });
    setColors(
      product.colors?.length
        ? product.colors.map((color: any) => ({ id: color.id, name: color.name, hex: color.hex }))
        : [{ name: 'Black', hex: '#111111' }]
    );
    setFiles([]);
    setFileColorMap([]);
    setReplaceImages(false);
    setMsg('');
    setErr('');
    setTab('add');
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    setErr('');
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('price', form.price);
      fd.append('category', form.category);
      fd.append('shortDescription', form.shortDescription);
      fd.append('description', form.description);
      fd.append('fabric', form.fabric);
      fd.append('care', form.care);
      fd.append('fitNotes', form.fitNotes);
      fd.append('isNew', String(form.isNew));
      fd.append('isFeatured', String(form.isFeatured));
      fd.append('sizes', JSON.stringify(form.sizes));
      fd.append('colors', JSON.stringify(colors.filter((c) => c.name.trim())));
      fd.append('imageColorIndexes', JSON.stringify(fileColorMap));
      fd.append('replaceImages', String(replaceImages));
      files.forEach((f) => fd.append('images', f));

      if (editingProductId !== null) {
        await api.updateProduct(editingProductId, fd);
        setMsg('Product updated successfully');
      } else {
        await api.createProduct(fd);
        setMsg('Product created successfully');
      }
      setEditingProductId(null);
      setForm({
        name: '',
        price: '',
        category: 'tees',
        shortDescription: '',
        description: '',
        fabric: '',
        care: '',
        fitNotes: '',
        isNew: false,
        isFeatured: false,
        sizes: ['S', 'M', 'L', 'XL'],
      });
      setColors([{ name: 'Black', hex: '#111111' }]);
      setFiles([]);
      setFileColorMap([]);
      setReplaceImages(false);
      setTab('products');
      loadProducts();
      loadStats();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this product permanently?')) return;
    try {
      await api.deleteProduct(id);
      loadProducts();
      loadStats();
      setMsg('Product deleted');
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: 'Products' },
    { id: 'add', label: 'Add Product' },
    { id: 'orders', label: 'Orders' },
    { id: 'users', label: 'Users' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <div className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Extasy Admin</h1>
            <p className="text-xs text-[#6B7280]">Signed in as {user.email}</p>
          </div>
          <Link to="/" className="text-sm text-[#6B7280] hover:text-[#111111]">
            ← Back to store
          </Link>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id ? 'border-[#C2410C] text-[#C2410C]' : 'border-transparent text-[#6B7280] hover:text-[#111111]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {msg && <div className="mb-4 p-3 bg-green-50 text-green-800 text-sm rounded">{msg}</div>}
        {err && <div className="mb-4 p-3 bg-red-50 text-red-800 text-sm rounded">{err}</div>}

        {tab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Products', value: stats.productCount, icon: Package },
                { label: 'Users', value: stats.userCount, icon: Users },
                { label: 'Orders', value: stats.orderCount, icon: ShoppingCart },
                { label: 'Revenue', value: formatNaira(Number(stats.revenue || 0)), icon: DollarSign },
              ].map((s) => (
                <div key={s.label} className="bg-white border border-[#E5E7EB] p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-[#6B7280] tracking-wide uppercase">{s.label}</span>
                    <s.icon size={16} className="text-[#6B7280]" />
                  </div>
                  <p className="text-2xl font-semibold">{s.value}</p>
                </div>
              ))}
            </div>
            {stats.lowStock?.length > 0 && (
              <div className="bg-white border border-[#E5E7EB] p-5">
                <h3 className="text-sm font-semibold mb-3">Low stock alert</h3>
                <ul className="text-sm space-y-1">
                  {stats.lowStock.map((r: any, i: number) => (
                    <li key={i} className="flex justify-between">
                      <span>{r.name} ({r.size})</span>
                      <span className="text-red-600 font-medium">{r.stock} left</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === 'products' && (
          <div className="bg-white border border-[#E5E7EB] overflow-hidden">
            <div className="p-4 border-b border-[#E5E7EB] flex justify-between items-center">
              <h2 className="text-sm font-semibold tracking-wide uppercase">All products</h2>
              <button onClick={startNewProduct} className="flex items-center gap-1 text-sm bg-[#111111] text-white px-3 py-2 hover:bg-[#C2410C]">
                <Plus size={14} /> Add
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#FAFAFA] text-left text-xs text-[#6B7280] uppercase tracking-wide">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Colors</th>
                    <th className="p-3">Status</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-t border-[#E5E7EB]">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          {(p.images?.[0] || p.colors?.[0]?.images?.[0]) && (
                            <img
                              src={mediaUrl(p.images?.[0]?.url || p.colors?.[0]?.images?.[0]?.url || '')}
                              alt=""
                              className="w-10 h-12 object-cover bg-[#F5F5F5]"
                            />
                          )}
                          <div>
                            <p className="font-medium">{p.name}</p>
                            <p className="text-xs text-[#6B7280]">{p.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 capitalize">{p.category}</td>
                      <td className="p-3">{formatNaira(Number(p.price))}</td>
                      <td className="p-3">
                        <div className="flex gap-1">
                          {(p.colors || []).map((c: any) => (
                            <span key={c.id} title={c.name} className="w-4 h-4 rounded-full border border-[#E5E7EB]" style={{ background: c.hex }} />
                          ))}
                        </div>
                      </td>
                      <td className="p-3">
                        {p.is_new && <span className="text-[10px] bg-black text-white px-1.5 py-0.5 mr-1">NEW</span>}
                        {p.in_stock ? <span className="text-green-600">In stock</span> : <span className="text-red-600">Out</span>}
                      </td>
                      <td className="p-3">
                        <button onClick={() => startEditProduct(p)} className="text-[#6B7280] hover:text-[#C2410C] mr-3" title="Edit product" aria-label={`Edit ${p.name}`}>
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => handleDelete(p.id)} className="text-[#6B7280] hover:text-red-600" title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[#6B7280]">
                        No products yet. Add your first drop.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'add' && (
          <form onSubmit={handleSaveProduct} className="bg-white border border-[#E5E7EB] p-6 max-w-3xl space-y-6">
            <h2 className="text-sm font-semibold tracking-wide uppercase">{editingProductId !== null ? 'Edit product' : 'New product'}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Price (₦ Naira) *</label>
                <input required type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm bg-white">
                  <option value="tees">Tees</option>
                  <option value="hoodies">Hoodies</option>
                  <option value="bottoms">Bottoms</option>
                  <option value="outerwear">Outerwear</option>
                  <option value="accessories">Accessories</option>
                </select>
              </div>
              <div className="flex items-end gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} /> New
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Short description</label>
              <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Full description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Fabric</label>
                <input value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Care</label>
                <input value={form.care} onChange={(e) => setForm({ ...form, care: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Fit notes</label>
                <input value={form.fitNotes} onChange={(e) => setForm({ ...form, fitNotes: e.target.value })} className="w-full border border-[#E5E7EB] px-3 py-2 text-sm" />
              </div>
            </div>

            {/* Colors */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-medium">Colors (variants)</label>
                <button type="button" onClick={addColor} className="text-xs text-[#C2410C] hover:underline">+ Add color</button>
              </div>
              <div className="mb-3">
                <p className="text-xs text-[#6B7280] mb-2">Popular colors</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_COLORS.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => addPopularColor(color)}
                      className="inline-flex items-center gap-1.5 border border-[#E5E7EB] px-2 py-1 text-xs hover:border-[#111111]"
                    >
                      <span className="w-3 h-3 rounded-full border border-[#D1D5DB]" style={{ backgroundColor: color.hex }} />
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                {colors.map((c, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input type="color" value={c.hex} onChange={(e) => updateColor(i, 'hex', e.target.value)} className="w-10 h-10 border border-[#E5E7EB] cursor-pointer" />
                    <input placeholder="Color name" value={c.name} onChange={(e) => updateColor(i, 'name', e.target.value)} className="flex-1 border border-[#E5E7EB] px-3 py-2 text-sm" />
                    <button type="button" onClick={() => removeColor(i)} className="p-2 text-[#6B7280] hover:text-red-600"><X size={14} /></button>
                  </div>
                ))}
              </div>
            </div>

            {/* Images */}
            <div>
              <label className="text-xs font-medium block mb-2">Images (assign to color if needed)</label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#E5E7EB] p-8 cursor-pointer hover:border-[#111111] transition-colors">
                <Upload size={24} className="text-[#6B7280] mb-2" />
                <span className="text-sm text-[#6B7280]">Click or drop images (jpg, png, webp); they’ll be optimized to WebP</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
              </label>
              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm border border-[#E5E7EB] p-2">
                      <span className="truncate flex-1">{f.name}</span>
                      <select
                        value={fileColorMap[i] ?? ''}
                        onChange={(e) => {
                          const v = e.target.value === '' ? null : Number(e.target.value);
                          setFileColorMap((prev) => prev.map((x, idx) => (idx === i ? v : x)));
                        }}
                        className="border border-[#E5E7EB] text-xs px-2 py-1 bg-white"
                      >
                        <option value="">General</option>
                        {colors.map((c, ci) => (
                          <option key={ci} value={ci}>{c.name || `Color ${ci + 1}`}</option>
                        ))}
                      </select>
                      <button type="button" onClick={() => removeFile(i)} className="text-[#6B7280] hover:text-red-600"><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {editingProductId !== null && files.length > 0 && (
              <div className="space-y-1">
                <label className="flex items-start gap-2 text-xs text-[#6B7280]">
                  <input
                    type="checkbox"
                    checked={replaceImages}
                    onChange={(e) => setReplaceImages(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Replace existing photos with the selected files (use this to restore missing images).</span>
                </label>
                {!replaceImages && (
                  <p className="ml-5 text-xs text-[#6B7280]">Leave unchecked to keep existing photos and add these.</p>
                )}
              </div>
            )}
            <button type="submit" disabled={submitting} className="w-full bg-[#111111] text-white py-3.5 text-sm font-medium hover:bg-[#C2410C] disabled:opacity-60">
              {submitting ? 'Saving…' : editingProductId !== null ? 'Save changes' : 'Create product'}
            </button>
          </form>
        )}

        {tab === 'orders' && (
          <div className="bg-white border border-[#E5E7EB] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAFAFA] text-left text-xs text-[#6B7280] uppercase">
                <tr>
                  <th className="p-3">Order</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-[#E5E7EB]">
                    <td className="p-3 font-medium">{o.order_number}</td>
                    <td className="p-3">{o.email}</td>
                    <td className="p-3">{formatNaira(Number(o.total))}</td>
                    <td className="p-3 capitalize">{o.status}</td>
                    <td className="p-3 text-[#6B7280]">{new Date(o.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={5} className="p-8 text-center text-[#6B7280]">No orders yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'users' && (
          <div className="bg-white border border-[#E5E7EB] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FAFAFA] text-left text-xs text-[#6B7280] uppercase">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-[#E5E7EB]">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${u.role === 'admin' ? 'bg-[#111111] text-white' : 'bg-[#E5E7EB]'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3 text-[#6B7280]">{new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
