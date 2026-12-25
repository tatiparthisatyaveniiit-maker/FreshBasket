const { query } = require('../config/db');
const { getLowStockThreshold } = require('../services/notification.service');

const LOCAL_IMAGE_BY_SLUG = {
  apple: '/images/apple.jpg',
  banana: '/images/banana.jpg',
  mango: '/images/mango.jpg',
  orange: '/images/orange.jpg',
  grapes: '/images/grapes.jpg',
  watermelon: '/images/watermelon.jpg',
  pineapple: '/images/pineapple.jpg',
  papaya: '/images/papaya.jpg',
  pomegranate: '/images/pomegranate.jpg',
  guava: '/images/guava.jpg',
  'round-sesame-chuppulu': '/images/snacks/round-sesame-chuppulu.jpg',
  'puffed-rice-rolls': '/images/snacks/puffed-rice-rolls.jpg',
  'sweet-diamond-bites': '/images/snacks/sweet-diamond-bites.jpg',
  'jaggery-ring-murukku': '/images/snacks/jaggery-ring-murukku.jpg',
  'ragi-laddu': '/images/snacks/ragi-laddu.jpg',
  'sweet-boondi-pack': '/images/snacks/sweet-boondi-pack.jpg',
  'crispy-spiral-murukku': '/images/snacks/crispy-spiral-murukku.jpg',
  'golden-corn-rings': '/images/snacks/golden-corn-rings.jpg',
  'crispy-cornflakes-mixture': '/images/snacks/crispy-cornflakes-mixture.jpg',
  'classic-masala-mixture': '/images/snacks/cornflakes-mixture.jpg',
  'cornflakes-mixture': '/images/snacks/cornflakes-mixture.jpg',
  'brown-murukku-bits': '/images/snacks/brown-murukku-bits.jpg',
  'finger-murukku-sticks': '/images/snacks/finger-murukku-sticks.jpg',
  'golden-curved-murukku': '/images/snacks/golden-curved-murukku.jpg',
  'kara-sev-mixture': '/images/snacks/kara-sev-mixture.jpg',
  'masala-kara-boondi': '/images/snacks/masala-kara-boondi.jpg',
  'pappu-chekkalu': '/images/snacks/pappu-chekkalu.jpg',
  'peanut-chikki': '/images/snacks/peanut-chikki.jpg',
  'red-masala-chegodilu': '/images/snacks/red-masala-chegodilu.jpg',
  'roasted-peanuts': '/images/snacks/roasted-peanuts.jpg',
  'sesame-laddu': '/images/snacks/sesame-laddu.jpg',
  'spicy-sesame-chekkalu': '/images/snacks/spicy-sesame-chekkalu.jpg',
  'thin-yellow-sev': '/images/snacks/thin-yellow-sev.jpg',
  'yellow-janthikalu': '/images/snacks/yellow-janthikalu.jpg',
  'yellow-ribbon-pakoda': '/images/snacks/yellow-ribbon-pakoda.jpg',
  'coconut-burfi': '/images/snacks/coconut-burfi.jpg',
  'coconut-laddu': '/images/snacks/coconut-laddu.jpg',
};

const SNACK_CATEGORIES = ['traditional snacks', 'mixtures & nuts', 'homemade sweets', 'snacks'];

function normalizeProductImageUrl(rawUrl, slug, unitLabel) {
  const cleaned = String(rawUrl || '').trim().replace(/\\/g, '/');
  if (cleaned) {
    if (cleaned.startsWith('http://') || cleaned.startsWith('https://') || cleaned.startsWith('data:')) {
      return cleaned;
    }
    if (cleaned.startsWith('/public/')) {
      return cleaned.slice('/public'.length);
    }
    if (cleaned.startsWith('public/')) {
      return `/${cleaned.slice('public/'.length)}`;
    }
    return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  }
  if (slug && LOCAL_IMAGE_BY_SLUG[slug]) {
    return LOCAL_IMAGE_BY_SLUG[slug];
  }
  return unitLabel === 'pack' ? '/images/fallback-snack.svg' : '/images/fallback-fruit.svg';
}

function formatProduct(row, thresholdKg = 5) {
  const stockKg = Number(row.stock_kg);
  const unitLabel = row.unit_label || (SNACK_CATEGORIES.includes(String(row.category || '').toLowerCase()) ? 'pack' : 'kg');
  const inStock = row.is_available && stockKg > 0;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    category: row.category,
    pricePerKg: Number(row.price_per_kg),
    stockKg,
    unitLabel,
    imageUrl: normalizeProductImageUrl(row.image_url, row.slug, unitLabel),
    origin: row.origin || '',
    isAvailable: row.is_available,
    isFeatured: row.is_featured,
    inStock,
    isLowStock: inStock && stockKg <= thresholdKg,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      section = '',
      sort = 'featured',
      featured = '',
      inStockOnly = '',
    } = req.query;

    const thresholdKg = await getLowStockThreshold();
    const conditions = [];
    const params = [];

    if (search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(name) LIKE $${params.length} OR LOWER(description) LIKE $${params.length} OR LOWER(category) LIKE $${params.length})`
      );
    }

    const normalizedSection = section.trim().toLowerCase();
    if (normalizedSection === 'snacks') {
      conditions.push(`(unit_label = 'pack' OR LOWER(category) = ANY(ARRAY['traditional snacks', 'mixtures & nuts', 'homemade sweets', 'snacks']))`);
    } else if (normalizedSection === 'fruits') {
      conditions.push(`(unit_label != 'pack' AND LOWER(category) != ALL(ARRAY['traditional snacks', 'mixtures & nuts', 'homemade sweets', 'snacks']))`);
    }

    if (category.trim() && category.trim().toLowerCase() !== 'all') {
      if (category.trim().toLowerCase() === 'snacks') {
        conditions.push(`(unit_label = 'pack' OR LOWER(category) = ANY(ARRAY['traditional snacks', 'mixtures & nuts', 'homemade sweets', 'snacks']))`);
      } else {
        params.push(category.trim());
        conditions.push(`LOWER(category) = LOWER($${params.length})`);
      }
    }

    if (featured === 'true') {
      conditions.push('is_featured = TRUE');
    }

    if (inStockOnly === 'true') {
      conditions.push('is_available = TRUE AND stock_kg > 0');
    }

    let orderBy = 'is_available DESC, (stock_kg > 0) DESC, is_featured DESC, name ASC';
    if (sort === 'price_asc') orderBy = 'price_per_kg ASC, name ASC';
    else if (sort === 'price_desc') orderBy = 'price_per_kg DESC, name ASC';
    else if (sort === 'name_asc') orderBy = 'name ASC';
    else if (sort === 'newest') orderBy = 'created_at DESC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT id, name, slug, description, category, price_per_kg, stock_kg, unit_label, image_url, origin, is_available, is_featured, created_at, updated_at
       FROM products
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    const catRes = await query(
      `SELECT category, COUNT(*)::int AS count,
              COUNT(*) FILTER (WHERE is_available = TRUE AND stock_kg > 0)::int AS available_count
       FROM products
       GROUP BY category
       ORDER BY category ASC`
    );

    return res.json({
      success: true,
      products: result.rows.map((r) => formatProduct(r, thresholdKg)),
      categories: catRes.rows.map((c) => ({
        name: c.category,
        count: c.count,
        availableCount: c.available_count,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function listCategories(_req, res, next) {
  try {
    const result = await query(
      `SELECT category,
              COUNT(*)::int AS count,
              MIN(image_url) AS sample_image,
              MIN(slug) AS sample_slug,
              MIN(unit_label) AS sample_unit
       FROM products
       GROUP BY category
       ORDER BY category ASC`
    );
    return res.json({
      success: true,
      categories: result.rows.map((r) => ({
        name: r.category,
        count: r.count,
        sampleImage: normalizeProductImageUrl(r.sample_image, r.sample_slug, r.sample_unit),
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const isNumeric = /^\d+$/.test(idOrSlug);
    const thresholdKg = await getLowStockThreshold();

    const result = await query(
      `SELECT id, name, slug, description, category, price_per_kg, stock_kg, unit_label, image_url, origin, is_available, is_featured, created_at, updated_at
       FROM products
       WHERE ${isNumeric ? 'id = $1' : 'slug = $1'}`,
      [isNumeric ? Number(idOrSlug) : idOrSlug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const product = formatProduct(result.rows[0], thresholdKg);

    const relatedRes = await query(
      `SELECT id, name, slug, description, category, price_per_kg, stock_kg, unit_label, image_url, origin, is_available, is_featured, created_at, updated_at
       FROM products
       WHERE id != $1 AND is_available = TRUE AND stock_kg > 0
       ORDER BY (category = $2) DESC, is_featured DESC, name ASC
       LIMIT 4`,
      [product.id, product.category]
    );

    return res.json({
      success: true,
      product,
      related: relatedRes.rows.map((r) => formatProduct(r, thresholdKg)),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  formatProduct,
  normalizeProductImageUrl,
  listProducts,
  listCategories,
  getProduct,
};
