import { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import type { ToolSeoContent } from '../data/seoContent';

interface ToolGuideAndFaqProps {
  content: ToolSeoContent;
}

export function ToolGuideAndFaq({ content }: ToolGuideAndFaqProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div id="official-guide" className="mt-14 pt-12 border-t border-slate-200 space-y-12 scroll-mt-20">
      {/* Official Guide Section */}
      <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
            {content.guideTitle}
          </h2>
          {content.guideParagraphs.map((paragraph, i) => (
            <p key={i} className="text-[15px] leading-7 text-slate-600 max-w-[70ch]">
              {paragraph}
            </p>
          ))}
        </div>

        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-slate-900">Quick Compliance Checklist</h3>
          <ul className="mt-4 space-y-3">
            {content.guideChecklist.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                <Check className="w-4 h-4 text-civic shrink-0 mt-1" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
      </article>

      {/* Reference Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">{content.tableTitle}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-600">
                {content.tableHeaders.map((header) => (
                  <th key={header} className="py-3 px-5">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {content.tableRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  {row.cells.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`py-3 px-5 ${
                        ci === 0 ? 'font-medium text-slate-900' : 'text-slate-600 tabular-nums'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible FAQ Accordion */}
      <section aria-label="Frequently Asked Questions" className="max-w-3xl">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-4">
          Frequently Asked Questions
        </h2>
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {content.faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-50/70 transition-colors min-h-[52px]"
                >
                  <span className="text-sm font-semibold text-slate-900 leading-snug">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
