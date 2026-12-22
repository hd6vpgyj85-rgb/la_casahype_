// Utilidades compartidas por index.html, admin.html y producto.html.

function slugify(text){
  return (text || "")
    .toString()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function money(n){
  return Number(n).toLocaleString("es-MX", {style:"currency", currency:"MXN", maximumFractionDigits:0});
}

// stock null/undefined = no se controla inventario para ese producto.
function stockInfo(stock){
  if(stock === null || stock === undefined || stock === "") return { tracked:false, soldOut:false, low:false, stock:null };
  const n = Number(stock);
  return { tracked:true, soldOut: n <= 0, low: n > 0 && n <= 5, stock: n };
}

function getSupabaseClient(){
  if(window.SUPABASE_URL && window.SUPABASE_ANON_KEY && window.supabase){
    return window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  }
  return null;
}

// Carga productos desde Supabase; si no hay config o falla, usa fallbackProducts.
// Siempre regresa cada producto con un campo `slug` (el de la base de datos,
// o uno calculado a partir del nombre si no existe).
async function loadAllProducts(fallbackProducts){
  const client = getSupabaseClient();
  if(client){
    const { data, error } = await client
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });
    if(!error && data && data.length){
      return data.map(p => ({
        id: p.id, name: p.name, brand: p.brand, cat: p.category,
        price: p.price, badge: p.badge, sizes: p.sizes || [],
        desc: p.description, img: p.image_url, stock: p.stock,
        slug: p.slug || slugify(p.name),
      }));
    }
  }
  return fallbackProducts.map(p => ({ ...p, slug: p.slug || slugify(p.name) }));
}
