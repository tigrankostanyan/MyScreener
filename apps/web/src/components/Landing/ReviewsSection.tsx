import React, { useEffect, useRef, useState } from 'react';
import { Check, Star } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useI18n } from '@/i18n';
import { useSiteBranding } from '@/providers/SiteBrandingProvider';
import { REVIEWS_ROW_1, REVIEWS_ROW_2, type ReviewItem } from './reviewsData';
import { ScrollRevealRise } from './ScrollChoreo';

const AVATAR_GRADIENTS = [
  'from-[#168FD6]/30 to-[#24C4E8]/15 text-[#BCEFFF]',
  'from-emerald-500/30 to-teal-500/15 text-emerald-200',
  'from-amber-500/30 to-orange-500/15 text-amber-200',
  'from-violet-500/30 to-purple-500/15 text-violet-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) {
    const word = parts[0];
    const caps = word.slice(1).match(/[A-Z]/);
    if (caps) return `${word[0]}${caps[0]}`.toUpperCase();
    return word.slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ReviewCard({ review }: { review: ReviewItem }) {
  const { tr } = useI18n();
  return (
    <article className="w-[330px] sm:w-[385px] shrink-0 rounded-2xl bg-[#090E18]/92 border border-white/[0.08] hover:border-[#24C4E8]/35 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors duration-300 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-full bg-gradient-to-br ${review.avatarBg} border border-white/10 flex items-center justify-center text-xs font-bold shrink-0`}
            >
              {review.initials}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white truncate">
                {review.name}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {tr(review.meta, review.metaRu)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                size={13}
                className={
                  idx < review.rating
                    ? 'fill-[#FBBF24] text-[#FBBF24]'
                    : 'text-slate-700'
                }
              />
            ))}
          </div>
        </div>

        <h3 className="mt-4 text-[15px] font-semibold text-white leading-snug tracking-tight">
          {tr(review.title, review.titleRu)}
        </h3>
        <p className="mt-2 text-xs sm:text-[13px] text-slate-400 leading-relaxed line-clamp-3">
          {tr(review.body, review.bodyRu)}
        </p>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
        <span className="w-3.5 h-3.5 rounded-full bg-[#168FD6]/20 flex items-center justify-center text-[#24C4E8]">
          <Check size={9} strokeWidth={2.5} />
        </span>
        <span>{tr('Verified trader', 'Подтверждённый трейдер')}</span>
      </div>
    </article>
  );
}

export function ReviewsSection() {
  const { tr } = useI18n();
  const { reviews: backendReviews } = useSiteBranding();
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const row1ScrollX = useTransform(scrollYProgress, [0, 1], [80, -100]);
  const row2ScrollX = useTransform(scrollYProgress, [0, 1], [-100, 80]);

  const mappedBackend: ReviewItem[] = backendReviews.map((r, idx) => ({
    id: r.id,
    name: r.authorName,
    initials: getInitials(r.authorName),
    avatarBg: AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length],
    meta: r.authorMeta,
    metaRu: r.authorMeta,
    rating: r.rating,
    title: r.title,
    titleRu: r.title,
    body: r.body,
    bodyRu: r.body,
  }));

  const row1Base =
    mappedBackend.length > 0
      ? mappedBackend.filter((_, i) => i % 2 === 0)
      : REVIEWS_ROW_1;
  const row2Base =
    mappedBackend.length > 1
      ? mappedBackend.filter((_, i) => i % 2 === 1)
      : mappedBackend.length === 1
        ? mappedBackend
        : REVIEWS_ROW_2;

  const row1 = [...row1Base, ...row1Base, ...row1Base];
  const row2 = [...row2Base, ...row2Base, ...row2Base];

  return (
    <section
      id="reviews"
      ref={sectionRef}
      aria-label={tr('Trader Reviews', 'Отзывы трейдеров')}
      className={`relative z-10 bg-transparent py-24 sm:py-32 overflow-hidden ${
        inView ? '' : 'ms-offscreen-paused'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1080px] h-[680px] rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(36,196,232,0.22) 0%, rgba(22,143,214,0.1) 42%, transparent 74%)',
        }}
      />

      <div className="landing-container relative z-20 px-6 sm:px-10 lg:px-14 mb-10 sm:mb-14">
        <ScrollRevealRise distance={44} tilt={4}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <h2 className="landing-display text-4xl sm:text-6xl lg:text-[68px] text-white leading-[1.02]">
                {tr('Trusted by active', 'Выбор активных')}
                <br />
                <span className="text-ms-gradient">
                  {tr('traders worldwide', 'трейдеров по всему миру')}
                </span>
              </h2>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      size={17}
                      className="fill-[#FBBF24] text-[#FBBF24] drop-shadow-[0_0_8px_rgba(251,191,36,0.40)]"
                    />
                  ))}
                </div>
                <span className="landing-display text-2xl text-white">4.9</span>
                <span className="text-sm text-slate-400 font-medium">/ 5.0</span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-400">
                {tr(
                  'Average rating from 480+ verified desk traders',
                  'Средняя оценка от 480+ активных трейдеров и десков'
                )}
              </p>
            </div>
          </div>
        </ScrollRevealRise>
      </div>

      <div className="relative z-10 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 sm:h-32 bg-gradient-to-b from-[#03050A] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 sm:h-32 bg-gradient-to-t from-[#03050A] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-16 sm:w-32 bg-gradient-to-r from-[#03050A] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-16 sm:w-32 bg-gradient-to-l from-[#03050A] to-transparent"
        />
        <div className="py-28 sm:py-40">
          <div className="-rotate-[7deg] sm:-rotate-[8deg] scale-[1.08] space-y-5">
            <div className="overflow-visible">
              <motion.div style={{ x: row1ScrollX }}>
                <div className="ms-reviews-track-left flex items-stretch gap-5 pr-5">
                  {row1.map((review, idx) => (
                    <ReviewCard key={`r1-${review.name}-${idx}`} review={review} />
                  ))}
                </div>
              </motion.div>
            </div>

            <div className="overflow-visible">
              <motion.div style={{ x: row2ScrollX }}>
                <div className="ms-reviews-track-right flex items-stretch gap-5 pr-5">
                  {row2.map((review, idx) => (
                    <ReviewCard key={`r2-${review.name}-${idx}`} review={review} />
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
