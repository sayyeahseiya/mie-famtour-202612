import { useRef, useState } from 'react';
import {
  Bus,
  ClipboardCheck,
  Compass,
  Plane,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import {
  DAY_PLANS,
  INSPECTION_NOTES,
  SUMMARY_CARDS,
  TOUR_META,
  type DayId,
} from './data/itinerary';
import { DayRouteMap } from './components/DayRouteMap';
import { DayScheduleTable } from './components/DayScheduleTable';

type FilterOption = 'ALL' | DayId;

const FILTER_TABS: { id: FilterOption; label: string }[] = [
  { id: 'ALL', label: '全部 5 天' },
  { id: 'D1', label: 'D1（12/14）' },
  { id: 'D2', label: 'D2（12/15）' },
  { id: 'D3', label: 'D3（12/16）' },
  { id: 'D4', label: 'D4（12/17）' },
  { id: 'D5', label: 'D5（12/18）' },
];

function getSummaryCardIcon(id: string) {
  switch (id) {
    case 'flights':
      return <Plane className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />;
    case 'transport':
      return <Bus className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />;
    case 'highlights':
      return <Sparkles className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />;
    default:
      return <ClipboardCheck className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />;
  }
}

export default function App() {
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>('ALL');
  const [activeStopByDay, setActiveStopByDay] = useState<Record<DayId, number | null>>({
    D1: null,
    D2: null,
    D3: null,
    D4: null,
    D5: null,
  });

  const contentTopRef = useRef<HTMLDivElement | null>(null);
  const dayMapRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const visibleDays =
    selectedFilter === 'ALL'
      ? DAY_PLANS
      : DAY_PLANS.filter((day) => day.id === selectedFilter);

  const handleFilterChange = (filterId: FilterOption) => {
    setSelectedFilter(filterId);
    if (contentTopRef.current) {
      const rect = contentTopRef.current.getBoundingClientRect();
      if (rect.top < 0) {
        contentTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleSelectStop = (dayId: DayId, order: number | null, scrollToMap = false) => {
    setActiveStopByDay((prev) => ({
      ...prev,
      [dayId]: order,
    }));

    if (scrollToMap && order != null) {
      const mapWrapper = dayMapRefs.current[dayId];
      if (mapWrapper) {
        const y = mapWrapper.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111827] flex flex-col">
      {/* Header Overview (Normal scroll flow to respect 15% mobile sticky cap) */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#1D6A5E] font-medium mb-2">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{TOUR_META.subtitle}</span>
          </div>

          <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F2942] tracking-tight text-balance">
            {TOUR_META.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
            <span className="font-medium text-slate-800 tabular-nums">{TOUR_META.period}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="tabular-nums">{TOUR_META.updatedAt}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span>{TOUR_META.timezoneRule}</span>
          </div>
        </div>
      </header>

      {/* Sticky Day Switcher Bar (Compact single row ~58px, <= 15% mobile viewport) */}
      <nav
        aria-label="考察天數切換"
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="行程日期篩選"
            className="flex items-center gap-1.5 py-2 overflow-x-auto no-scrollbar"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = selectedFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleFilterChange(tab.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-[0.98] ${
                    isActive
                      ? 'bg-[#0F2942] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-[#0F2942]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main ref={contentTopRef} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 sm:space-y-12">
        {/* Daily Itinerary Sections */}
        <div className="space-y-10 sm:space-y-14">
          {visibleDays.map((day) => (
            <section
              key={day.id}
              aria-labelledby={`heading-${day.id}`}
              className="space-y-4 sm:space-y-5"
            >
              {/* Day Section Header */}
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-4 sm:px-6 sm:py-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500 mb-1.5">
                  <span className="font-bold text-[#1D6A5E] tabular-nums">
                    {day.id}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-medium text-slate-700 tabular-nums">
                    {day.dateLabel}（{day.weekday}）
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-600">{day.routeSummary}</span>
                </div>

                <h2
                  id={`heading-${day.id}`}
                  className="text-lg sm:text-xl font-bold text-[#0F2942] leading-snug text-balance"
                >
                  {day.title}
                </h2>

                <div className="mt-2 text-xs sm:text-sm text-slate-600">
                  <span className="font-medium text-slate-700">當晚住宿：</span>
                  <span>{day.accommodation}</span>
                </div>
              </div>

              {/* Day Route Map + Stop Order Buttons + Schedule Table */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div
                  ref={(el) => {
                    dayMapRefs.current[day.id] = el;
                  }}
                  className="lg:col-span-5 lg:sticky lg:top-[76px]"
                >
                  <DayRouteMap
                    day={day}
                    activeStopOrder={activeStopByDay[day.id]}
                    onSelectStop={(order) => handleSelectStop(day.id, order, false)}
                  />
                </div>

                <div className="lg:col-span-7">
                  <DayScheduleTable
                    day={day}
                    activeStopOrder={activeStopByDay[day.id]}
                    onSelectStop={(order) => handleSelectStop(day.id, order, true)}
                  />
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* Bottom 4 Summary Cards + Inspection Notes */}
        <section
          aria-labelledby="summary-heading"
          className="pt-6 border-t border-slate-200 space-y-6"
        >
          <div>
            <h2
              id="summary-heading"
              className="font-editorial text-xl sm:text-2xl font-bold text-[#0F2942]"
            >
              全行程實務總覽與同業考察重點
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              彙整航班銜接、交通配置、考察設施亮點與產品包裝注意事項
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {SUMMARY_CARDS.map((card) => (
              <article
                key={card.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col"
              >
                <div className="flex items-start gap-2.5 mb-1">
                  <div className="mt-1">{getSummaryCardIcon(card.id)}</div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#0F2942] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 pt-4 border-t border-slate-100 space-y-3.5 text-sm">
                  {card.points.map((point) => (
                    <div key={point.label}>
                      <dt className="font-semibold text-[#0F2942] text-xs sm:text-sm">
                        {point.label}
                      </dt>
                      <dd className="text-slate-600 text-xs sm:text-sm leading-relaxed mt-0.5 tabular-nums">
                        {point.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>

          {/* 考察備註 */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <StickyNote className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#0F2942]">考察備註</h3>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
              {INSPECTION_NOTES.map((note, idx) => (
                <li key={idx} className="tabular-nums">
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>2026年12月 三重縣 FAM Tour 考察行程（台灣旅行社同業專用）</span>
          <span className="tabular-nums">資料基準：2026/12/9 確認・更新</span>
        </div>
      </footer>
    </div>
  );
}
