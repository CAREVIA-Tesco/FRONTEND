import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Film, MessageSquareQuote } from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import PageHero from '../components/PageHero';
import { useBookNow } from '../components/BookNow';
import { ReviewGrid, publishedReviews, useCustomerReviews } from '../components/HappyCustomers';

// /testimonials – every customer review the admin team publishes in Admin → Customer Reviews
// (text and video, with the customer's photo when one was uploaded). Nothing here is hard-coded.
export default function Testimonials() {
  const { reviews, loaded } = useCustomerReviews();
  const all = publishedReviews(reviews);
  const videos = all.filter((r) => r.type === 'video').length;
  const [filter, setFilter] = useState('all');
  const shown = all.filter((r) => filter === 'all' || r.type === filter);
  const bookNow = useBookNow();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Testimonials – Carevaa';
    return () => { document.title = 'Carevaa | Doctors, Nurses & Home Care Services'; };
  }, []);

  const chip = (key, label, Icon) => (
    <button type="button" onClick={() => setFilter(key)} aria-pressed={filter === key}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${filter === key ? 'bg-accent text-white border-accent' : 'bg-white text-primary border-black/10 hover:border-accent hover:text-accent'}`}>
      {Icon && <Icon className="w-4 h-4" />} {label}
    </button>
  );

  return (
    <div className="theme-portea font-sans text-primary bg-cream min-h-screen overflow-x-clip" data-testid="testimonials-page">
      <SiteHeader />
      <PageHero eyebrow="Patient stories" title="Happy Customers" desc="Real stories from the families we care for – in their own words." crumbs={[['Testimonials']]} />

      <section className="py-12 lg:py-16 px-5 sm:px-8">
        <div className="max-w-[1320px] mx-auto">
          {videos > 0 && videos < all.length && (
            <div className="flex flex-wrap justify-center gap-2 mb-8" role="group" aria-label="Show testimonials">
              {chip('all', `All (${all.length})`)}
              {chip('video', `Videos (${videos})`, Film)}
              {chip('text', `Written (${all.length - videos})`, MessageSquareQuote)}
            </div>
          )}
          {!loaded && !all.length ? (
            <p className="text-center text-gray-500 py-16">Loading testimonials…</p>
          ) : shown.length ? (
            <ReviewGrid reviews={shown} />
          ) : (
            <p className="text-center text-gray-500 py-16" data-testid="no-testimonials">Testimonials will appear here soon.</p>
          )}

          <div className="mt-14 text-center bg-white rounded-2xl ring-1 ring-black/[0.06] p-8 max-w-2xl mx-auto">
            <h2 className="font-poppins font-semibold text-2xl">Care your family can trust</h2>
            <p className="mt-2 text-gray-600">Book a verified doctor, nurse or caregiver – at home or online.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => bookNow()} className="bg-secondary hover:bg-secondary-hover text-white px-6 py-3 rounded-lg font-bold">Book Now</button>
              <Link to="/doctors" className="inline-flex items-center gap-2 border border-primary/15 px-6 py-3 rounded-lg font-bold hover:border-accent hover:text-accent">Find doctors <ArrowRight className="w-4 h-4" /></Link>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
