import { Link } from 'react-router-dom';
import { Sprout, HeartHandshake, Award, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
            About FreshBasket
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-fresh-950 sm:text-5xl">
            Honest fruit, straight from morning markets to your table
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600">
            FreshBasket began as a single neighborhood fruit shop built on one simple promise: never
            sell fruit we wouldn&apos;t serve to our own family. By digitizing our inventory and
            delivery workflow, you now get real-time stock visibility, honest per-kg pricing, and
            fast doorstep delivery without losing the personal care of a local grocer.
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Every dawn, we inspect each crate of apples, Alphonso mangoes, Nagpur oranges, grapes,
            and tropical melons for natural sweetness, aroma, and crispness — so your basket arrives
            fresh, juicy, and ready to enjoy.
          </p>
          <Link to="/shop" className="btn-primary mt-8">
            Explore Fresh Harvest <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-fresh-50 shadow-lift">
          <img
            src="/images/about-orchard.jpg"
            alt="Wooden crates of fresh seasonal orchard fruits"
            className="aspect-[4/3] w-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/images/fallback-hero.svg';
            }}
          />
        </div>
      </div>

      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Sprout,
            title: 'Direct Farm Sourcing',
            text: 'Partnered with growers across Shimla, Ratnagiri, Nagpur, Nashik, and Kerala for peak-season flavor.',
          },
          {
            icon: Award,
            title: 'Hand-Sorted Quality',
            text: 'Every single order is handpicked and weighed freshly right after you place your order.',
          },
          {
            icon: HeartHandshake,
            title: 'Neighborhood Trust',
            text: 'Simple Cash on Delivery checkout, fair pricing, and direct communication with our shop owner.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-3xl border border-fresh-100 bg-white p-7 shadow-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sun-100 text-fresh-800">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
