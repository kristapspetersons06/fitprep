import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  Microscope,
} from 'lucide-react';
import { ExerciseScience } from '../types/training';

interface ExerciseVisualProps {
  name: string;
  imagePath?: string;
  formCues?: string[];
  science?: ExerciseScience;
  defaultShowForm?: boolean;
}

export const ExerciseVisual: React.FC<ExerciseVisualProps> = ({
  name,
  imagePath,
  formCues,
  science,
  defaultShowForm = false,
}) => {
  const [formOpen, setFormOpen] = useState(defaultShowForm);
  const [scienceOpen, setScienceOpen] = useState(false);

  if (!imagePath && !science) return null;

  return (
    <div className="space-y-2 pt-1">
      {/* Touch-Friendly Accordion Trigger Row */}
      <div className="grid grid-cols-2 gap-2">
        {imagePath && (
          <button
            type="button"
            aria-expanded={formOpen}
            onClick={() => setFormOpen((prev) => !prev)}
            className={`min-h-[44px] px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1 transition ${
              formOpen
                ? 'bg-glacier/15 border-glacier/50 text-glacier'
                : 'bg-obsidian border-borderSubtle text-slate-300 hover:border-slate-500'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-left leading-tight">
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Form Guide</span>
            </span>
            {formOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>
        )}

        {science && (
          <button
            type="button"
            aria-expanded={scienceOpen}
            onClick={() => setScienceOpen((prev) => !prev)}
            className={`min-h-[44px] px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-1 transition ${
              scienceOpen
                ? 'bg-summit/15 border-summit/50 text-summit'
                : 'bg-obsidian border-borderSubtle text-slate-300 hover:border-slate-500'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 text-left leading-tight">
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span>PubMed &amp; Bio</span>
            </span>
            {scienceOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>
        )}
      </div>

      {/* Expandable Form Diagram & Cue Panel */}
      {formOpen && imagePath && (
        <div className="bg-[#0F151D] border border-borderSubtle rounded-xl p-3 space-y-2.5">
          <div className="rounded-lg overflow-hidden border border-borderSubtle/80 bg-[#0F151D]">
            <img
              src={imagePath}
              alt={`${name} biomechanical form diagram`}
              loading="lazy"
              className="w-full h-auto max-h-56 object-contain mx-auto block"
            />
          </div>
          {formCues && formCues.length > 0 && (
            <ul className="space-y-1 text-xs text-slate-300 leading-relaxed">
              {formCues.map((cue, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-glacier font-bold mt-0.5">•</span>
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Expandable PubMed & Biomechanics Panel */}
      {scienceOpen && science && (
        <div className="bg-obsidian border border-summit/30 rounded-xl p-3 space-y-2.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-summit">
              <Microscope className="w-3.5 h-3.5" />
              {science.primaryFocus}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{science.whyOptimal}</p>
          </div>

          <div className="space-y-2 border-t border-borderSubtle pt-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-glacier" />
              Peer-Reviewed Evidence
            </div>
            {science.pubmedCitations.map((citation, idx) => (
              <div
                key={idx}
                className="bg-card border border-borderSubtle rounded-lg p-2.5 space-y-1 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-bold text-white">{citation.authorsYear}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400 italic">{citation.journal}</span>
                    {citation.pmid && (
                      <span className="px-1.5 py-0.5 rounded bg-glacier/15 border border-glacier/30 text-glacier font-mono text-[10px] font-semibold">
                        PMID: {citation.pmid}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-slate-300 leading-relaxed">{citation.finding}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
