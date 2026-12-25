import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  Leaf,
  Clock,
  Sparkles,
  Loader2,
  Star,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { EXPECTED_DELIVERY_TIME, handleImageError, resolveImageUrl } from '../../lib/format';
import ProductCard from '../../components/customer/ProductCard';

const WHY_CHOOSE_US = [
  {
    icon: Leaf,
    title: 'Farm-Direct Freshness',
    desc: 'Every crate is sourced directly from verified partner orchards and sorted by hand each morning.',
  },
  {
    icon: Truck,
    title: `Delivery at ${EXPECTED_DELIVERY_TIME}`,
    desc: 'Simple evening delivery right to your campus doorstep at 5:00 PM every day.',
  },
  {
    icon: ShieldCheck,
    title: '100% Quality Promise',
    desc: 'Naturally ripened, chemical-free produce weighed accurately in front of your order pack.',
  },
  {
    icon: Clock,
    title: 'Live Stock & Instant Updates',
    desc: 'Real-time availability from our shop ensures you only order fruits genuinely ready to dispatch.',
  },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [snacks, setSnacks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/products?featured=true'),
      apiRequest('/products?section=snacks'),
      apiRequest('/products/categories'),
    ])
      .then(([prodData, snackData, catData]) => {
        if (!active) return;
        setFeatured((prodData.products || []).slice(0, 8));
        setSnacks((snackData.products || []).slice(0, 8));
        setCategories(catData.categories || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-fresh-50 via-cream-50 to-sun-50">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-fresh-200 bg-white px-3.5 py-1 text-xs font-semibold text-fresh-800">
              <Sparkles className="h-3.5 w-3.5 text-fresh-600" />
              Expected Delivery: {EXPECTED_DELIVERY_TIME} · Cash on Delivery
            </span>

            <h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-fresh-950 sm:text-5xl">
              Fresh Fruits &amp; Crispy Snacks, Delivered at {EXPECTED_DELIVERY_TIME}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Order fresh seasonal fruits per kg and homemade campus snacks starting at ₹50 —
              simple pricing, live stock updates, and easy order cancellation.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/shop" className="btn-primary px-7 py-3 text-sm">
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/shop?section=snacks" className="btn-secondary px-6 py-3 text-sm">
                Browse Snacks
              </Link>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-fresh-200/70 pt-5">
              <div>
                <p className="font-display text-2xl font-bold text-fresh-800">₹50</p>
                <p className="text-xs font-medium text-slate-500">Most Snack Packs</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-fresh-800">{EXPECTED_DELIVERY_TIME}</p>
                <p className="text-xs font-medium text-slate-500">Expected Delivery</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-fresh-800">Free</p>
                <p className="text-xs font-medium text-slate-500">Delivery over ₹399</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <img
                src="/images/hero-fruits.jpg"
                alt="Fresh colorful fruits and snacks"
                className="aspect-[4/3] w-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/images/fallback-hero.svg';
                }}
              />
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sun-100 text-fresh-900">
                    <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">Fruits &amp; Snacks Packed Fresh</p>
                    <p className="text-xs text-slate-500">Fresh daily · Pay on delivery</p>
                  </div>
                </div>
                <Link
                  to="/shop"
                  className="hidden shrink-0 rounded-full bg-fresh-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-fresh-700 sm:inline-flex"
                >
                  Explore
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
              Explore By Taste
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-fresh-950">
              Popular Categories
            </h2>
          </div>
          <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-bold text-fresh-700 hover:underline">
            View all fruits <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 text-center shadow-sm transition-colors hover:border-fresh-300"
            >
              <div className="aspect-square overflow-hidden rounded-xl bg-cream-100">
                <img
                  src={resolveImageUrl(cat.sampleImage)}
                  alt={cat.name}
                  className="h-full w-full object-cover"
                  onError={(e) => handleImageError(e)}
                />
              </div>
              <h3 className="mt-2.5 text-xs font-bold text-slate-900 group-hover:text-fresh-700 sm:text-sm">
                {cat.name}
              </h3>
              <p className="text-[11px] text-slate-500">{cat.count} item(s)</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Fruits */}
      <section className="bg-white py-16 border-y border-fresh-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
                Customer Favorites
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-fresh-950">
                Featured Fruits &amp; Snacks
              </h2>
            </div>
            <Link to="/shop" className="btn-secondary py-2.5 text-xs">
              Browse Full Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-fresh-600" />
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Snacks Section */}
      {snacks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-600">
                Crispy &amp; Homemade
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-fresh-950">
                Popular Snacks
              </h2>
            </div>
            <Link to="/shop?section=snacks" className="btn-secondary py-2.5 text-xs">
              View All Snacks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {snacks.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
            Why Choose FreshBasket
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-fresh-950 sm:text-4xl">
            Freshness you can see, taste, and trust
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            We combine the warmth of your local fruit shop with real-time digital inventory and
            convenient home delivery.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_US.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fresh-50 text-fresh-700">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-fresh-700 via-fresh-600 to-fresh-800 px-8 py-12 text-white shadow-lift sm:px-14">
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-block rounded-full bg-sun-300 px-3 py-1 text-xs font-bold text-fresh-950">
                Order Today · Pay on Delivery
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
                Fill your kitchen basket with goodness today
              </h2>
              <p className="mt-2 text-sm text-fresh-100 sm:text-base">
                Free delivery on orders above ₹399. Handpicked, packed with care, and delivered straight to your door.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-sun-300 px-8 py-3.5 text-sm font-extrabold text-fresh-950 shadow-soft transition hover:bg-sun-200"
            >
              Start Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
