import { Link } from 'react-router-dom';
import { Leaf, ShoppingBasket, ArrowRight, Sparkles } from 'lucide-react';

export default function RoleSelectPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-fresh-50 via-cream-50 to-sun-50 px-4 py-12">
      <div className="bg-orchard-pattern pointer-events-none absolute inset-0 opacity-60" />

      {/* Decorative soft glows */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-fresh-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-sun-200/60 blur-3xl" />

      <div className="relative z-10 w-full max-w-2xl">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-3 rounded-full border border-fresh-200 bg-white px-4 py-2 shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-fresh-600 text-white shadow-soft">
              <Leaf className="h-5 w-5 fill-current" />
            </span>
            <span className="text-left leading-none">
              <span className="block font-display text-2xl font-bold tracking-tight text-fresh-950">
                Fresh<span className="text-fresh-600">Basket</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Orchard Fresh
              </span>
            </span>
          </div>

          <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-fresh-950 sm:text-5xl">
            Welcome to FreshBasket
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Fresh seasonal fruits and homemade snacks delivered right to your campus. Start
            shopping directly — no registration or login required.
          </p>
        </div>

        {/* Student Welcome Card */}
        <div className="mx-auto mt-10 max-w-lg">
          <Link
            to="/home"
            className="group flex flex-col justify-between rounded-3xl border-2 border-fresh-200 bg-white p-7 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-fresh-500 hover:shadow-lift sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-fresh-100 text-fresh-700 transition group-hover:bg-fresh-600 group-hover:text-white">
                  <ShoppingBasket className="h-7 w-7" />
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sun-100 px-3 py-1 text-[11px] font-bold text-fresh-900">
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  No Login Required
                </span>
              </div>

              <h2 className="mt-6 font-display text-2xl font-bold text-fresh-950">Student</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Browse fresh fruits and crispy snacks, add items to your cart, check out with your
                hostel details, and place orders directly without registering.
              </p>
            </div>

            <div className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-fresh-600 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition group-hover:bg-fresh-700">
              Continue as Student
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
