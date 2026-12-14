import { MapPin } from 'lucide-react';
import type { DayPlan, ScheduleItem } from '../data/itinerary';

interface DayScheduleTableProps {
  day: DayPlan;
  activeStopOrder: number | null;
  onSelectStop: (order: number) => void;
}

function getCategoryStyle(category: string): string {
  if (category.includes('視察') || category.includes('體驗')) {
    return 'text-[#1D6A5E] font-semibold';
  }
  if (category.includes('住宿') || category.includes('營運') || category.includes('晚餐') || category.includes('午餐')) {
    return 'text-[#0F2942] font-semibold';
  }
  if (category.includes('航空') || category.includes('船')) {
    return 'text-[#0F2942] font-medium';
  }
  return 'text-slate-500 font-medium';
}

function formatTimeRange(item: ScheduleItem): string {
  if (item.endTime) {
    return `${item.startTime} – ${item.endTime}`;
  }
  return item.startTime;
}

export function DayScheduleTable({
  day,
  activeStopOrder,
  onSelectStop,
}: DayScheduleTableProps) {
  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <h3 className="text-sm font-semibold text-[#0F2942]">
          當日詳細行程表
        </h3>
        <span className="text-xs text-slate-500 tabular-nums">
          共 {day.schedule.length} 項行程
        </span>
      </div>

      {/* Mobile View: Spacious, single-column readable rows (no cramped table overflow) */}
      <div className="md:hidden divide-y divide-slate-200">
        {day.schedule.map((item) => {
          const isStopActive =
            item.stopOrder != null && activeStopOrder === item.stopOrder;
          const isMove = item.category === '移動';

          return (
            <div
              key={item.id}
              className={`px-4 py-3.5 transition-colors ${
                isStopActive
                  ? 'bg-[#1D6A5E]/[0.06]'
                  : isMove
                  ? 'bg-slate-50/50'
                  : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {/* Top metadata line: Time · Area · Category (Zero-pill clean text) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mb-1">
                    <span className="font-semibold text-[#0F2942] tabular-nums">
                      {formatTimeRange(item)}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-600">{item.area}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={getCategoryStyle(item.category)}>
                      {item.category}
                    </span>
                  </div>

                  {/* Facility / Activity Title */}
                  <div
                    className={`text-[15px] leading-snug ${
                      isMove ? 'text-slate-600 font-normal' : 'text-[#111827] font-medium'
                    }`}
                  >
                    {item.facility}
                  </div>

                  {item.timeNote && (
                    <div className="text-xs text-amber-800 mt-1">
                      ※ {item.timeNote}
                    </div>
                  )}
                </div>

                {item.stopOrder != null && (
                  <button
                    type="button"
                    onClick={() => onSelectStop(item.stopOrder!)}
                    className={`inline-flex items-center gap-1 min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                      isStopActive
                        ? 'bg-[#1D6A5E] text-white border-[#1D6A5E]'
                        : 'bg-white text-[#0F2942] border-slate-300 hover:border-[#1D6A5E]'
                    }`}
                    aria-label={`在地圖定位停靠點 ${item.stopOrder}`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="tabular-nums">#{item.stopOrder}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop/Tablet View: Crisp aligned table with tabular numerals */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 w-[132px] whitespace-nowrap">時間（JST）</th>
              <th className="py-3 px-3 w-[130px] whitespace-nowrap">區域</th>
              <th className="py-3 px-3 w-[124px] whitespace-nowrap">類別</th>
              <th className="py-3 px-4">設施・行程</th>
              <th className="py-3 px-4 w-[96px] text-right whitespace-nowrap">路線節點</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {day.schedule.map((item) => {
              const isStopActive =
                item.stopOrder != null && activeStopOrder === item.stopOrder;
              const isMove = item.category === '移動';

              return (
                <tr
                  key={item.id}
                  className={`transition-colors ${
                    isStopActive
                      ? 'bg-[#1D6A5E]/[0.06]'
                      : isMove
                      ? 'bg-slate-50/40'
                      : 'bg-white hover:bg-slate-50/60'
                  }`}
                >
                  <td className="py-3 px-4 align-top tabular-nums font-medium text-[#0F2942] whitespace-nowrap">
                    <div>{formatTimeRange(item)}</div>
                    {item.timeNote && (
                      <div className="text-[11px] font-normal text-amber-800 mt-0.5">
                        {item.timeNote}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 align-top text-slate-600 whitespace-nowrap">
                    {item.area}
                  </td>
                  <td className={`py-3 px-3 align-top whitespace-nowrap ${getCategoryStyle(item.category)}`}>
                    {item.category}
                  </td>
                  <td
                    className={`py-3 px-4 align-top ${
                      isMove ? 'text-slate-600' : 'text-[#111827] font-medium'
                    }`}
                  >
                    {item.facility}
                  </td>
                  <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                    {item.stopOrder != null ? (
                      <button
                        type="button"
                        onClick={() => onSelectStop(item.stopOrder!)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                          isStopActive
                            ? 'bg-[#1D6A5E] text-white border-[#1D6A5E]'
                            : 'bg-white text-[#0F2942] border-slate-300 hover:border-[#1D6A5E]'
                        }`}
                      >
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        <span className="tabular-nums">#{item.stopOrder}</span>
                      </button>
                    ) : (
                      <span className="text-slate-300 text-xs">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
