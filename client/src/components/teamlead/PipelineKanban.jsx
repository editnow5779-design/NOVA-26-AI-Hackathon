import React, { useState } from 'react';
import { ShieldAlert, Clock, ArrowRight, ArrowLeft, GripVertical } from 'lucide-react';
import { STAGES } from '../../lib/constants.js';
import { getSlaMeta } from '../../lib/formatters.js';

export function PipelineKanban({ columns, onMoveStage }) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {STAGES.map((stage, stageIdx) => {
        const cards = columns[stage.id] || [];
        const isOver = dragOverStage === stage.id;
        return (
          <div
            key={stage.id}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStage(stage.id);
            }}
            onDragLeave={() => setDragOverStage(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverStage(null);
              const id = e.dataTransfer.getData('text/plain') || draggingId;
              if (id) onMoveStage(id, stage.id);
              setDraggingId(null);
            }}
            className={`flex min-h-[340px] flex-col rounded-xl border p-2.5 transition ${
              isOver
                ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-200'
                : 'border-slate-200 bg-slate-100/70'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`h-2 w-2 shrink-0 rounded-full ${stage.dot}`} />
                <span className="truncate text-xs font-bold text-slate-800">{stage.short}</span>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-sm tabular-nums">
                {cards.length}
              </span>
            </div>

            <div className="flex-1 space-y-2">
              {cards.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center text-[11px] text-slate-400">
                  Drop lead here
                </div>
              ) : (
                cards.map((stu) => {
                  const sla = getSlaMeta(stu.sla_due_at, stu.stage);
                  const isMinorPending = stu.is_minor && stu.parental_consent_status !== 'verified';
                  return (
                    <div
                      key={stu.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(stu.id);
                        e.dataTransfer.setData('text/plain', stu.id);
                      }}
                      className="group cursor-grab active:cursor-grabbing rounded-xl border border-slate-200 bg-white p-3 shadow-card hover:border-indigo-300 transition space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <GripVertical className="h-3 w-3 shrink-0 text-slate-300 group-hover:text-slate-500" />
                            <span className="truncate text-xs font-bold text-slate-900">{stu.full_name}</span>
                          </div>
                          <div className="pl-4 text-[10px] text-slate-500 truncate">
                            {stu.course_interest} • {stu.language}
                          </div>
                        </div>
                        <span className={`shrink-0 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold tabular-nums ${sla.cls}`}>
                          <Clock className="h-2.5 w-2.5" />
                          {sla.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 pl-4">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                          {stu.assigned_counsellor_name?.split(' ')[0] || 'Unassigned'}
                        </span>
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-medium text-indigo-700">
                          {stu.source}
                        </span>
                        {isMinorPending && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                            <ShieldAlert className="h-2.5 w-2.5" /> Minor
                          </span>
                        )}
                      </div>

                      {/* Accessible Click-to-Move Controls */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 pl-4">
                        <button
                          disabled={stageIdx === 0}
                          onClick={() => onMoveStage(stu.id, STAGES[stageIdx - 1].id)}
                          title="Move back"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-25"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <span className="font-mono text-[9px] text-slate-400 pii-protected">
                          {stu.contact_token.slice(-6)}
                        </span>
                        <button
                          disabled={stageIdx === STAGES.length - 1}
                          onClick={() => onMoveStage(stu.id, STAGES[stageIdx + 1].id)}
                          title="Advance stage"
                          className="rounded p-1 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-25"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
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
