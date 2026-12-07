import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, Pause, Quote } from 'lucide-react';
import api, { reviewVideoUrl } from '../services/api';
import { readCache, writeCache } from '../services/persistentCache';

// Homepage "Happy Customers": only the text and video reviews the admin team adds in
// Admin → Customer Reviews. The last list is remembered so the section does not jump on reload.
export function useCustomerReviews() {
  const [reviews, setReviews] = useState(() => readCache('customer-reviews') || []);
  const [loaded, setLoaded] = useState(() => readCache('customer-reviews') !== undefined);
  useEffect(() => {
    let live = true;
    api.customerReviews()
      .then((d) => { if (!live) return; const list = d.reviews || []; setReviews(list); setLoaded(true); writeCache('customer-reviews', list); })
      .catch(() => { if (live) setLoaded(true); });
    return () => { live = false; };
  }, []);
  return { reviews, loaded };
}

// customer photo (uploaded in Admin → Customer Reviews) or the first letter of the name
function Avatar({ r, size = 'w-12 h-12 text-lg' }) {
  return r.photo
    ? <img src={r.photo} alt={r.name} className={`${size} rounded-full object-cover shrink-0 ring-2 ring-white shadow-sm`} data-testid="review-photo" />
    : <span className={`${size} rounded-full bg-gradient-to-br from-accent to-primary text-white font-bold flex items-center justify-center shrink-0`} aria-hidden="true">{initial(r.name)}</span>;
}

const initial = (name = '') => String(name).trim().charAt(0).toUpperCase() || '★';

export function TextReviewCard({ r }) {
  const [open, setOpen] = useState(false);
  const long = String(r.text || '').length > 220;
  return (
    <figure className="h-full bg-white rounded-2xl ring-1 ring-black/[0.06] shadow-[0_10px_34px_-18px_color-mix(in_srgb,var(--color-primary)_35%,transparent)] p-6 lg:p-7 flex flex-col relative overflow-hidden" data-testid="text-review">
      <Quote className="absolute -top-2 right-4 w-20 h-20 text-accent/[0.07] rotate-180" aria-hidden="true" />
 <span className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center" aria-hidden="true"><Quote className="w-5 h-5 fill-current rotate-180" /></span>
      <blockquote className={`relative mt-4 text-[15px] lg:text-[16px] leading-[1.75] text-gray-700 ${open ? '' : 'line-clamp-6'}`}>“{r.text}”</blockquote>
      {long && <button type="button" onClick={() => setOpen(!open)} className="self-start mt-2 font-semibold text-accent underline underline-offset-4 text-[14px]">{open ? 'Read less' : 'Read more'}</button>}
      <figcaption className="mt-auto pt-6 flex items-center gap-3.5">
        <Avatar r={r} />
        <span className="min-w-0">
          <span className="block font-bold text-primary text-[16px] truncate">{r.name}</span>
          <span className="block text-[13px] text-gray-500 truncate">{r.place || 'Carevaa customer'}</span>
        </span>
      </figcaption>
    </figure>
  );
}

// a video review: big play / pause button over the video, and the usual controls while it plays
export function VideoReviewCard({ r, playing, onPlay }) {
  const ref = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  useEffect(() => { if (playing !== r.id && ref.current && !ref.current.paused) ref.current.pause(); }, [playing, r.id]);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { onPlay(r.id); v.play().catch(() => {}); } else v.pause();
  };
  return (
    <figure className="h-full bg-white rounded-2xl ring-1 ring-black/[0.06] shadow-[0_10px_34px_-18px_color-mix(in_srgb,var(--color-primary)_35%,transparent)] overflow-hidden flex flex-col" data-testid="video-review">
      <div className="relative aspect-[4/5] bg-deep">
        <video
          ref={ref}
          src={`${reviewVideoUrl(r.videoId)}#t=0.1`}
          preload="metadata"
          playsInline
          controls={isPlaying}
          onPlay={() => { setIsPlaying(true); onPlay(r.id); }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          className="absolute inset-0 w-full h-full object-contain"
          aria-label={`Video review by ${r.name}`}
        />
        {!isPlaying && (
          <button type="button" onClick={toggle} aria-label={`Play video review by ${r.name}`} className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/45 via-black/5 to-transparent group">
            <span className="w-16 h-16 rounded-full bg-white/95 text-accent flex items-center justify-center shadow-xl ring-8 ring-white/25 group-hover:scale-105 transition-transform"><Play className="w-7 h-7 ml-1 fill-current" /></span>
          </button>
        )}
        {isPlaying && (
          <button type="button" onClick={toggle} aria-label={`Pause video review by ${r.name}`} className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/70"><Pause className="w-5 h-5 fill-current" /></button>
        )}
      </div>
      <figcaption className="p-4 sm:p-5">
        <span className="flex items-center gap-3">
          {r.photo && <Avatar r={r} size="w-10 h-10 text-base" />}
          <span className="min-w-0">
            <span className="block font-bold text-primary text-[16px] truncate">{r.name}</span>
            <span className="block text-[13px] text-gray-500 truncate">{r.place || 'Carevaa customer'}</span>
          </span>
        </span>
        {r.text && <span className="block mt-2 text-[14px] leading-relaxed text-gray-700 line-clamp-3">“{r.text}”</span>}
      </figcaption>
    </figure>
  );
}

// all published reviews, text and video, in the admin's order – one grid used by the homepage (first 3)
// and by the /testimonials page (all of them)
export function ReviewGrid({ reviews }) {
  const [playing, setPlaying] = useState(null);
  return (
    <div className={`grid gap-5 lg:gap-7 sm:grid-cols-2 lg:grid-cols-3 ${reviews.length < 3 ? 'lg:flex lg:justify-center' : ''}`} data-testid="review-grid">
      {reviews.map((r) => (
        <div key={r.id} className={reviews.length < 3 ? 'lg:w-[380px]' : ''} data-testid="testimonial">
          {r.type === 'video' ? <VideoReviewCard r={r} playing={playing} onPlay={setPlaying} /> : <TextReviewCard r={r} />}
        </div>
      ))}
    </div>
  );
}

export const publishedReviews = (reviews) => reviews.filter((r) => (r.type === 'text' && r.text) || (r.type === 'video' && r.videoId));

// Homepage "Happy Customers": the first 3 reviews from Admin → Customer Reviews and a link to all of them
export default function HappyCustomers({ Heading }) {
  const { reviews } = useCustomerReviews();
  const all = publishedReviews(reviews);
  if (!all.length) return null;
  return (
    <section id="testimonials" className="py-14 lg:py-24 bg-gradient-to-b from-white via-tint/60 to-white" data-testid="happy-customers">
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8">
        <Heading eyebrow="Patient stories" title="Happy Customers" desc="Real stories from the families we care for – hear, in their own words, what Carevaa means to them." />
        <ReviewGrid reviews={all.slice(0, 3)} />
        <div className="text-center mt-10">
          <Link to="/testimonials" className="inline-flex items-center gap-2 rounded-full border-2 border-accent text-accent hover:bg-accent hover:text-white px-7 py-3 font-bold transition-colors" data-testid="view-all-testimonials">
            View all testimonials{all.length > 3 ? ` (${all.length})` : ''} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
