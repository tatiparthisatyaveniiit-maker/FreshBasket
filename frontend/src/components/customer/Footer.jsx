import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Clock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './Navbar';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-fresh-800 bg-fresh-950 text-fresh-50">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <BrandLogo dark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-fresh-200/80">
            Your neighborhood fruit shop gone digital. Hand-sorted seasonal fruits delivered fresh
            from trusted orchards straight to your kitchen.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-sun-300">Quick Links</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-fresh-100/85">
            <li><Link to="/" className="transition hover:text-white">Home</Link></li>
            <li><Link to="/shop" className="transition hover:text-white">Shop Fruits &amp; Snacks</Link></li>
            <li><Link to="/about" className="transition hover:text-white">About Our Farms</Link></li>
            <li><Link to="/my-orders" className="transition hover:text-white">My Orders</Link></li>
            <li><Link to="/contact" className="transition hover:text-white">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-sun-300">Shop Contact</h4>
          <ul className="mt-4 space-y-3 text-sm text-fresh-100/85">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sun-300" />
              <span>FreshBasket Market Hub, MG Road, Hyderabad — 500001</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-sun-300" />
              <span>+91 98765 43210</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-sun-300" />
              <span>owner@freshbasket.com</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-sun-300" />
              <span>Open Daily: 7:00 AM – 9:30 PM</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-sun-300">Owner Portal</h4>
          <p className="mt-4 text-sm leading-relaxed text-fresh-200/80">
            Manage daily fruit stock, prices, live customer orders, and real-time low-stock alerts.
          </p>
          <Link
            to="/admin/login"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-fresh-700 bg-fresh-900 px-4 py-2 text-xs font-semibold text-sun-200 transition hover:bg-fresh-800"
          >
            <ShieldCheck className="h-4 w-4" />
            Admin Dashboard
          </Link>
        </div>
      </div>

      <div className="border-t border-fresh-900 py-5 text-center text-xs text-fresh-300/70">
        © {new Date().getFullYear()} FreshBasket. Fruits &amp; snacks, delivered at 5:00 PM.
      </div>
    </footer>
  );
}
