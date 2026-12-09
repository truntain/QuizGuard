import { Check, Clock, ShieldCheck } from 'lucide-react';

export function HeroMockup() {
  return (
    <div className="relative w-full max-w-xl mx-auto pt-4 pb-12 sm:pb-16">
      {/* Back Window: Teacher Monitoring Dashboard */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden w-[92%] sm:w-[88%]">
        {/* Browser Chrome */}
        <div className="bg-slate-100 border-b border-slate-200 px-3.5 py-2 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          <div className="ml-3 flex-1 max-w-[200px] h-4 rounded-full bg-white border border-slate-200" />
        </div>

        {/* Monitoring Body */}
        <div className="grid grid-cols-12 min-h-[250px]">
          {/* Left Participant List */}
          <div className="col-span-4 border-r border-slate-100 p-3 space-y-2.5 bg-slate-50/60">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Thí sinh (21)
            </div>
            {[
              { color: 'bg-emerald-500', w: 'w-20' },
              { color: 'bg-emerald-500', w: 'w-16' },
              { color: 'bg-amber-400', w: 'w-24' },
              { color: 'bg-red-500', w: 'w-18' },
              { color: 'bg-emerald-500', w: 'w-20' },
              { color: 'bg-emerald-500', w: 'w-14' },
            ].map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${row.color}`} />
                <span className={`h-2 rounded-full bg-slate-200 ${row.w}`} />
              </div>
            ))}
          </div>

          {/* Right Live Stats */}
          <div className="col-span-8 p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800">
                Giám sát trực tiếp
              </span>
              <span className="text-[11px] font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-semibold">
                PIN 482913
              </span>
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-medium text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Phòng thi đang mở
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="text-xl font-extrabold font-mono text-slate-900">
                  17<span className="text-xs font-normal text-slate-400">/21</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Đang làm bài</div>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
                <div className="text-xl font-extrabold font-mono text-slate-900">
                  4<span className="text-xs font-normal text-slate-400">/21</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Đã nộp bài</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Front Overlapping Window: Student Exam Screen */}
      <div className="absolute right-0 bottom-0 w-[62%] sm:w-[56%] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="grid grid-cols-12 min-h-[215px]">
          {/* Dark Compact Rail */}
          <div className="col-span-2 bg-[#2B394B] p-2 flex flex-col items-center justify-between">
            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="space-y-1.5 w-full px-1">
              <div className="h-1 rounded bg-white/40" />
              <div className="h-1 rounded bg-white/25" />
              <div className="h-1 rounded bg-white/25" />
              <div className="h-1 rounded bg-amber-300" />
            </div>
            <div className="w-5 h-5 rounded-full bg-white/10" />
          </div>

          {/* Exam Question Area */}
          <div className="col-span-10 p-3.5 space-y-3">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-semibold text-slate-500">Câu 4 / 20</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                <Clock className="w-3 h-3 text-indigo-600" />
                14:28
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="h-2 rounded bg-slate-200 w-full" />
              <div className="h-2 rounded bg-slate-200 w-4/5" />
            </div>

            <div className="space-y-2 pt-1">
              {[
                { checked: false, label: 'w-24' },
                { checked: true, label: 'w-32' },
                { checked: true, label: 'w-20' },
                { checked: false, label: 'w-28' },
              ].map((opt, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                    opt.checked
                      ? 'border-indigo-500 bg-indigo-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded flex items-center justify-center ${
                      opt.checked
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-300'
                    }`}
                  >
                    {opt.checked && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className={`h-1.5 rounded bg-slate-300 ${opt.label}`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
