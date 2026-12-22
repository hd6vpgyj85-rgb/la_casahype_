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
      return data.map(p => {
        const images = (p.images && p.images.length) ? p.images : (p.image_url ? [p.image_url] : []);
        return {
          id: p.id, name: p.name, brand: p.brand, cat: p.category,
          price: p.price, badge: p.badge, sizes: p.sizes || [],
          desc: p.description, img: images[0] || p.image_url, images, stock: p.stock,
          slug: p.slug || slugify(p.name),
        };
      });
    }
  }
  return fallbackProducts.map(p => ({
    ...p,
    slug: p.slug || slugify(p.name),
    images: (p.images && p.images.length) ? p.images : (p.img ? [p.img] : []),
  }));
}

// Categorías del catálogo: sin Supabase configurado, o sin datos, usa fallbackCategories.
async function loadAllCategories(fallbackCategories){
  const client = getSupabaseClient();
  if(client){
    const { data, error } = await client
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if(!error && data && data.length) return data;
  }
  return fallbackCategories;
}

// Cupones: sin Supabase configurado, o sin cupones activos, regresa [] (la UI de cupón se oculta).
async function loadActiveCoupons(){
  const client = getSupabaseClient();
  if(!client) return [];
  const { data, error } = await client.from("coupons").select("*").eq("active", true);
  if(error || !data) return [];
  const now = new Date();
  return data.filter(c => !c.expires_at || new Date(c.expires_at) >= now);
}

function findCoupon(coupons, code){
  const needle = String(code || "").trim().toLowerCase();
  if(!needle) return null;
  return coupons.find(c => c.code.toLowerCase() === needle) || null;
}

function applyCouponToTotal(coupon, total){
  if(!coupon) return total;
  if(coupon.type === "percent") return Math.max(0, Math.round(total * (1 - coupon.value / 100)));
  return Math.max(0, total - coupon.value);
}

function couponLabel(coupon){
  return coupon.type === "percent" ? `${coupon.value}% de descuento` : `${money(coupon.value)} de descuento`;
}

// Reseñas: solo disponibles con Supabase configurado (requieren product_id real).
async function loadApprovedReviews(productId){
  const client = getSupabaseClient();
  if(!client || !productId) return [];
  const { data, error } = await client
    .from("reviews")
    .select("*")
    .eq("product_id", productId)
    .eq("approved", true)
    .order("created_at", { ascending: false });
  if(error || !data) return [];
  return data;
}

async function submitReview(productId, authorName, rating, comment){
  const client = getSupabaseClient();
  if(!client) return { error: "Reseñas no disponibles por ahora." };
  const { error } = await client.from("reviews").insert({
    product_id: productId,
    author_name: authorName,
    rating: rating,
    comment: comment,
    approved: false,
  });
  return { error: error ? error.message : null };
}

function reviewStats(reviews){
  if(!reviews.length) return { count: 0, avg: 0 };
  const sum = reviews.reduce((acc, r) => acc + Number(r.rating), 0);
  return { count: reviews.length, avg: sum / reviews.length };
}

function starsHtml(rating){
  const full = Math.round(rating);
  return Array.from({length:5}, (_,i) => i < full ? "★" : "☆").join("");
}

// Testimonios: sin Supabase configurado, o sin testimonios activos, regresa [] (la sección se oculta).
async function loadActiveTestimonials(){
  const client = getSupabaseClient();
  if(!client) return [];
  const { data, error } = await client
    .from("testimonials")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if(error || !data) return [];
  return data;
}
