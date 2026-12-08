import React, { useState } from 'react';
import { CalendarCheck2, Check, Flag, Mountain, Target, X } from 'lucide-react';
import { DEFAULT_ROADMAP_PHASES, PHASE_TRAINING_PLANS } from '../data/defaultPlan';
import { RoadmapPhase, RoadmapProgress } from '../types/training';

interface RoadmapTabProps {
  roadmap: RoadmapProgress;
  activePlanId: string;
  onActivatePhasePlan: (phaseId: string) => void;
  onToggleMilestone: (milestoneId: string) => void;
}

export const RoadmapTab: React.FC<RoadmapTabProps> = ({
  roadmap,
  activePlanId,
  onActivatePhasePlan,
  onToggleMilestone,
}) => {
  const [confirmPhase, setConfirmPhase] = useState<RoadmapPhase | null>(null);
  const [activatedToast, setActivatedToast] = useState<string | null>(null);

  const totalMilestones = DEFAULT_ROADMAP_PHASES.reduce(
    (sum, phase) => sum + phase.milestones.length,
    0
  );
  const completedCount = roadmap.completedMilestones.length;

  const handleConfirmActivate = () => {
    if (!confirmPhase) return;
    onActivatePhasePlan(confirmPhase.id);
    setActivatedToast(`Activated Phase ${confirmPhase.phaseNumber}: ${confirmPhase.title}`);
    setConfirmPhase(null);
    window.setTimeout(() => setActivatedToast(null), 3200);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* 2028 Objective Hero Card */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-glacier">
              <Mountain className="w-4 h-4" />
              2028 Alpine Objective
            </div>
            <h2 className="text-lg font-bold text-white mt-0.5">
              Mont Blanc &amp; Gran Paradiso
            </h2>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-400">Milestones</div>
            <div className="font-mono text-sm font-bold text-alpineEmerald">
              {completedCount}/{totalMilestones}
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Multi-year periodization from Latvia flat-land aerobic &amp; tendon durability to
          glaciated 4,000m+ alpine summits. Activate any phase schedule below without losing logs.
        </p>

        {activatedToast && (
          <div
            role="status"
            data-testid="phase-activated-banner"
            className="bg-alpineEmerald/15 border border-alpineEmerald/40 rounded-xl p-2.5 text-xs font-semibold text-alpineEmerald"
          >
            {activatedToast} — Today &amp; Week schedules updated.
          </div>
        )}
      </section>

      {/* Interactive Timeline */}
      <div className="space-y-3">
        {DEFAULT_ROADMAP_PHASES.map((phase) => {
          const phasePlan = PHASE_TRAINING_PLANS[phase.id];
          const isPlanActive = phasePlan ? activePlanId === phasePlan.id : false;
          const isRoadmapActive = roadmap.activePhaseId === phase.id;
          const isActive = isPlanActive || isRoadmapActive;

          const phaseCompleted = phase.milestones.filter((m) =>
            roadmap.completedMilestones.includes(m.id)
          ).length;
          const pct = Math.round((phaseCompleted / phase.milestones.length) * 100);

          return (
            <article
              key={phase.id}
              data-testid={`roadmap-card-${phase.id}`}
              className={`rounded-2xl border p-4 space-y-3 transition ${
                isActive
                  ? 'bg-card border-glacier/60 shadow-lg'
                  : 'bg-card/70 border-borderSubtle'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-obsidian border border-borderSubtle text-summit">
                      Phase {phase.phaseNumber}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{phase.timeframe}</span>
                    {isActive && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-glacier text-obsidian">
                        Active
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white">{phase.title}</h3>
                  <p className="text-xs text-slate-400">{phase.subtitle}</p>
                </div>
              </div>

              {/* Phase Key Focus Bullets */}
              <ul className="space-y-1.5 text-xs text-slate-300 bg-obsidian/70 border border-borderSubtle rounded-xl p-3">
                {phase.focus.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Target className="w-3.5 h-3.5 text-glacier shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Activate Phase Weekly Schedule Button */}
              <button
                type="button"
                data-testid={`activate-phase-btn-${phase.id}`}
                onClick={() => setConfirmPhase(phase)}
                className={`w-full min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                  isPlanActive
                    ? 'bg-glacier/15 border-glacier/50 text-glacier'
                    : 'bg-obsidian border-borderSubtle hover:border-glacier text-white'
                }`}
              >
                <CalendarCheck2 className="w-4 h-4" />
                {isPlanActive
                  ? `Active Schedule (${phasePlan.planName})`
                  : 'Activate Phase Schedule'}
              </button>

              {/* Milestone Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-400 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5 text-alpineEmerald" />
                    Phase Milestones
                  </span>
                  <span className="font-mono text-slate-300">
                    {phaseCompleted}/{phase.milestones.length} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-obsidian rounded-full overflow-hidden">
                  <div
                    className="h-full bg-alpineEmerald transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Milestone Checkboxes (44px+ Tap Targets) */}
              <div className="space-y-2">
                {phase.milestones.map((milestone) => {
                  const checked = roadmap.completedMilestones.includes(milestone.id);
                  return (
                    <button
                      key={milestone.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => onToggleMilestone(milestone.id)}
                      className={`w-full min-h-[46px] px-3 py-2 rounded-xl border text-left flex items-center gap-3 transition ${
                        checked
                          ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-white'
                          : 'bg-obsidian border-borderSubtle text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-alpineEmerald border-alpineEmerald text-obsidian'
                            : 'border-slate-500 bg-card'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <span className={`text-xs leading-snug ${checked ? 'line-through text-slate-400' : ''}`}>
                        {milestone.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirmation Dialog for Phase Schedule Activation */}
      {confirmPhase && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="phase-confirm-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm bg-card border border-glacier/50 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-mono font-bold uppercase text-glacier">
                  Switch Active Schedule
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Activate Phase {confirmPhase.phaseNumber}: {confirmPhase.title}?
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                onClick={() => setConfirmPhase(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-obsidian border border-borderSubtle text-slate-400 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This updates your 7-day plan in <strong className="text-white">Today</strong> and{' '}
              <strong className="text-white">Week</strong> to{' '}
              <span className="text-glacier font-semibold">
                {PHASE_TRAINING_PLANS[confirmPhase.id]?.planName}
              </span>
              . All logged workouts, streaks, and exercise history remain preserved.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmPhase(null)}
                className="min-h-[46px] rounded-xl bg-obsidian border border-borderSubtle text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-activate-phase-btn"
                onClick={handleConfirmActivate}
                className="min-h-[46px] rounded-xl bg-glacier text-obsidian text-xs font-extrabold"
              >
                Confirm &amp; Activate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
