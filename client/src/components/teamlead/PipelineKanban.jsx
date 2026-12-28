import React, { useState, useRef } from 'react';
import { ArrowRight, ArrowLeft, Lock } from 'lucide-react';
import { STAGES } from '../../lib/constants.js';
import { getSlaMeta } from '../../lib/formatters.js';

export function PipelineKanban({ columns, onMoveStage }) {
  const [draggingId, setDraggingId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // { stage, index }
  const draggingIdRef = useRef(null);

  const clearDrag = () => {
    draggingIdRef.current = null;
    setDraggingId(null);
    setDropTarget(null);
  };

  const handleCardDragOver = (e, stageId, cardIdx) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const isBottomHalf = e.clientY - rect.top > rect.height / 2;
    const targetIdx = isBottomHalf ? cardIdx + 1 : cardIdx;
    setDropTarget((prev) =>
      prev?.stage === stageId && prev?.index === targetIdx
        ? prev
        : { stage: stageId, index: targetIdx }
    );
  };

  const handleColumnDragOver = (e, stageId, fallbackIndex) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget((prev) =>
      prev?.stage === stageId && prev?.index === fallbackIndex
        ? prev
        : { stage: stageId, index: fallbackIndex }
    );
  };

  const commitDrop = (e, stageId, fallbackIndex) => {
    e.preventDefault();
    e.stopPropagation();
    const id = e.dataTransfer.getData('text/plain') || draggingIdRef.current || draggingId;
    const targetIdx =
      dropTarget?.stage === stageId ? dropTarget.index : fallbackIndex;
    clearDrag();
    if (!id) return;
    onMoveStage(id, stageId, targetIdx);
  };

  return (
    <div className="flex overflow-x-auto scroll-thin gap-3 pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 snap-x snap-mandatory xl:grid xl:grid-cols-5 xl:overflow-visible xl:pb-0">
      {STAGES.map((stage, stageIdx) => {
        const cards = columns[stage.id] || [];
        const isColTarget = dropTarget?.stage === stage.id;
        const showTopIndicator = isColTarget && dropTarget.index === 0;

        return (
          <div
            key={stage.id}
            onDragOver={(e) => handleColumnDragOver(e, stage.id, cards.length)}
            onDrop={(e) => commitDrop(e, stage.id, cards.length)}
            className={`flex w-[80vw] max-w-[280px] shrink-0 snap-start xl:w-auto xl:max-w-none xl:shrink min-h-[320px] xl:min-h-[340px] flex-col rounded-xl p-2.5 transition ${
              isColTarget
                ? 'bg-indigo-50/75 ring-2 ring-indigo-500/40 dark:bg-indigo-950/30'
                : 'border border-slate-200/80 bg-slate-200/45 dark:border-slate-800 dark:bg-[#111827]'
            }`}
          >
            {/* Column Header — dropping here inserts cleanly at index 0 (very top) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDropTarget({ stage: stage.id, index: 0 });
              }}
              onDrop={(e) => commitDrop(e, stage.id, 0)}
              className="mb-2.5 flex items-center justify-between px-1.5 py-1 rounded-md"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${stage.dot}`} />
                <span className="truncate text-[12px] font-semibold text-slate-800 dark:text-slate-200">
                  {stage.short}
                </span>
              </div>
              <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {cards.length}
              </span>
            </div>

            <div
              className="flex-1 space-y-2"
              onDragOver={(e) => {
                if (e.target === e.currentTarget) {
                  handleColumnDragOver(e, stage.id, cards.length === 0 ? 0 : cards.length);
                }
              }}
              onDrop={(e) => commitDrop(e, stage.id, cards.length === 0 ? 0 : cards.length)}
            >
              {/* Top-of-column insertion line */}
              {showTopIndicator && (
                <div className="h-1 w-full rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.65)] transition-all" />
              )}

              {cards.length === 0 ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropTarget({ stage: stage.id, index: 0 });
                  }}
                  onDrop={(e) => commitDrop(e, stage.id, 0)}
                  className={`rounded-lg border border-dashed py-10 text-center text-[11px] transition ${
                    isColTarget
                      ? 'border-indigo-400 bg-indigo-50/50 text-indigo-600 dark:border-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300'
                      : 'border-slate-300 text-slate-400 dark:border-slate-700'
                  }`}
                >
                  Drop at top
                </div>
              ) : (
                cards.map((stu, cardIdx) => {
                  const sla = getSlaMeta(stu.sla_due_at, stu.stage);
                  const isMinorPending =
                    stu.is_minor && stu.parental_consent_status !== 'verified';
                  const isDragging = draggingId === stu.id;
                  const showAfterLine =
                    isColTarget && dropTarget.index === cardIdx + 1;

                  return (
                    <React.Fragment key={stu.id}>
                      <div
                        draggable
                        onDragStart={(e) => {
                          draggingIdRef.current = stu.id;
                          setDraggingId(stu.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', stu.id);
                        }}
                        onDragEnd={clearDrag}
                        onDragOver={(e) => handleCardDragOver(e, stage.id, cardIdx)}
                        onDrop={(e) => commitDrop(e, stage.id, cardIdx)}
                        className={`group cursor-grab active:cursor-grabbing rounded-lg border border-slate-200/90 bg-white p-3 shadow-hairline transition-all duration-150 space-y-2 ${
                          isDragging
                            ? 'opacity-40 scale-[0.98] ring-2 ring-indigo-400'
                            : 'hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-500/60'
                        } dark:border-slate-700/80 dark:bg-[#182132]`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                                {stu.full_name}
                              </span>
                              {isMinorPending && (
                                <Lock
                                  className="h-3 w-3 shrink-0 text-amber-500"
                                  title="Minor consent pending"
                                />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {stu.course_interest} • {stu.language}
                            </div>
                          </div>
                          <span
                            title={sla.label}
                            className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                              sla.breached
                                ? 'bg-red-500'
                                : sla.urgent
                                ? 'bg-amber-500'
                                : 'bg-slate-300 dark:bg-slate-600'
                            }`}
                          />
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/70 text-[10px] text-slate-400">
                          <span className="truncate">
                            {stu.assigned_counsellor_name?.split(' ')[0] || '—'}
                          </span>
                          <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition">
                            <button
                              type="button"
                              disabled={stageIdx === 0}
                              onClick={() => onMoveStage(stu.id, STAGES[stageIdx - 1].id, 0)}
                              title={stageIdx > 0 ? `Move to top of ${STAGES[stageIdx - 1].short}` : 'Already in first stage'}
                              className="rounded p-1 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-700 dark:hover:text-white disabled:opacity-25"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={stageIdx === STAGES.length - 1}
                              onClick={() => onMoveStage(stu.id, STAGES[stageIdx + 1].id, 0)}
                              title={stageIdx < STAGES.length - 1 ? `Move to top of ${STAGES[stageIdx + 1].short}` : 'Already in final stage'}
                              className="rounded p-1 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300 disabled:opacity-25"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {showAfterLine && (
                        <div className="h-1 w-full rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.65)] transition-all" />
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
