/**
 * Screen 13: Last-Minute Clutch Planner (CLUTCH Engine)
 * Deterministic time-boxed preparation schedules: 15m, 30m, 1h, 2h, 3h, 6h, 1 day, or custom minutes.
 * Complete tasks, skip items, and recalculate immediately — realistic coverage with breaks & sleep.
 */
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Link, useRouter } from '../lib/router';
import { CLUTCH_PRESETS, generateClutchPlan } from '../engines/clutchEngine';
import type { ClutchPlan } from '../lib/db';
import { Icon } from '../components/Icon';

export default function ClutchPlannerPage() {
  const { activePacks, manifest, progress, mistakes, clutchPlans, upsertClutchPlan, isOnline, downloadSubject } = useApp();
  const { params } = useRouter();

  const packList = useMemo(() => Object.values(activePacks), [activePacks]);
  const [subjectId, setSubjectId] = useState<string>(
    params.get('subject') || packList[0]?.subject.id || 'rm-22hss203'
  );
  const [budgetMinutes, setBudgetMinutes] = useState<number>(
    Number(params.get('mins')) || 60
  );
  const [customMinutes, setCustomMinutes] = useState<string>('45');
  const [moduleNumber,setModuleNumber] = useState<number|undefined>(()=>{const n=Number(params.get('mod'));return n>=1&&n<=5?n:undefined});
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());

  const pack = activePacks[subjectId];
  useEffect(()=>{const sid=params.get('subject');if(sid)setSubjectId(sid);const mins=Number(params.get('mins'));if(mins>0)setBudgetMinutes(Math.max(1,Math.min(2880,mins)));const n=Number(params.get('mod'));setModuleNumber(n>=1&&n<=5?n:undefined);setSkippedIds(new Set())},[params]);

  const savedPlan = useMemo(
    () => clutchPlans.find((p) => !p.studySpace && p.subjectId === pack?.subject.id && p.budgetMinutes === budgetMinutes && p.moduleNumber === moduleNumber),
    [clutchPlans, pack?.subject.id, budgetMinutes, moduleNumber]
  );

  const [plan, setPlan] = useState<ClutchPlan | null>(null);
  const [downloadBusy,setDownloadBusy]=useState(false);
  const [downloadError,setDownloadError]=useState('');

  useEffect(() => {
    if (!pack) {
      setPlan(null);
      return;
    }
    if (savedPlan && skippedIds.size === 0) {
      setPlan(savedPlan);
    } else {
      const fresh = generateClutchPlan(pack, budgetMinutes, progress, mistakes, skippedIds, moduleNumber);
      setPlan(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack?.subject.id, pack?.packVersion, budgetMinutes, skippedIds, moduleNumber]);

  const recalculate = async (nextSkipped = skippedIds) => {
    if (!pack) return;
    const fresh = generateClutchPlan(pack, budgetMinutes, progress, mistakes, nextSkipped, moduleNumber);
    setPlan(fresh);
    await upsertClutchPlan(fresh);
  };

  const toggleTaskDone = async (taskId: string) => {
    if (!plan) return;
    const updated: ClutchPlan = {
      ...plan,
      tasks: plan.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    };
    setPlan(updated);
    await upsertClutchPlan(updated);
  };

  const skipAndRecalculate = async (taskId: string) => {
    const nextSkipped = new Set(skippedIds);
    nextSkipped.add(taskId);
    setSkippedIds(nextSkipped);
    await recalculate(nextSkipped);
  };

  const completedTasks = plan?.tasks.filter((t) => t.completed).length ?? 0;
  const totalTasks = plan?.tasks.length ?? 0;
  const pctDone = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="stack-lg" style={{ maxWidth: 920 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Clutch Last-Minute Planner</h1>
          <p className="page-subtitle">
            Tell spyll. how much time you actually have — get a realistic, prerequisite-aware study sequence.
          </p>
        </div>
        {(manifest?.subjects.length || packList.length) ? (
          <select
            className="select"
            style={{ width: 'auto', minWidth: 220 }}
            aria-label="Subject for Clutch plan"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setSkippedIds(new Set());
            }}
          >
            {(manifest?.subjects??packList.map(p=>p.subject)).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}{!activePacks[p.id]?' (download needed)':''}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {!pack ? (
        <div className="card stack-sm">
          <strong>Download the selected subject to generate a Clutch plan.</strong>
          {downloadError&&<span role="alert">{downloadError}</span>}
          <button type="button" className="btn btn-primary btn-sm" disabled={!isOnline||downloadBusy} onClick={async()=>{setDownloadBusy(true);setDownloadError('');try{await downloadSubject(subjectId)}catch{setDownloadError('Download failed. Please retry.')}finally{setDownloadBusy(false)}}}>{downloadBusy?'Downloading…':'Download selected subject'}</button>
          <Link to="/offline" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
            Offline Downloads
          </Link>
        </div>
      ) : (
        <>
          <div className="card card-compact stack-sm"><label className="label" htmlFor="clutch-scope">Study scope</label><select id="clutch-scope" className="select" value={moduleNumber??'all'} onChange={e=>{setModuleNumber(e.target.value==='all'?undefined:Number(e.target.value));setSkippedIds(new Set())}}><option value="all">Whole subject syllabus</option>{pack.modules.map(m=><option key={m.id} value={m.number}>Module {m.number}: {m.title}</option>)}</select></div>
          {/* Time Window Selector */}
          <div className="card stack-md">
            <div className="row-between">
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                Available Study Time
              </h2>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  setSkippedIds(new Set());
                  recalculate(new Set());
                }}
              >
                Recalculate fresh
              </button>
            </div>

            <div className="row-wrap">
              {CLUTCH_PRESETS.map((preset) => (
                <button
                  key={preset.minutes}
                  type="button"
                  className={`btn btn-sm ${budgetMinutes === preset.minutes ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={budgetMinutes === preset.minutes}
                  onClick={() => {
                    setBudgetMinutes(preset.minutes);
                    setSkippedIds(new Set());
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="row-wrap" style={{ paddingTop: 4 }}>
              <label className="row" style={{ fontSize: '0.88rem' }}>
                <span>Custom minutes:</span>
                <input
                  type="number"
                  min={1}
                  max={2880}
                  className="input"
                  style={{ width: 96, minHeight: 36 }}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="btn btn-sm btn-soft"
                onClick={() => {
                  const val = Math.max(1, Math.min(2880, Number(customMinutes) || 45));
                  setBudgetMinutes(val);
                  setSkippedIds(new Set());
                }}
              >
                Apply Custom Time
              </button>
            </div>
          </div>

          {plan && (
            <>
              <div className="notice-box info">
                <Icon name="bolt" size={18} />
                <div>
                  <strong>Realistic Scope ({plan.budgetMinutes} min):</strong> {plan.honestNotice}
                </div>
              </div>

              <div className="card card-compact stack-sm">
                <div className="row-between" style={{ fontSize: '0.88rem' }}>
                  <span>
                    Plan progress: <strong>{completedTasks}/{totalTasks}</strong> tasks done
                  </span>
                  <strong>{pctDone}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pctDone}%` }} />
                </div>
              </div>

              <div className="stack-sm">
                {plan.tasks.map((task, idx) => (
                  <div
                    key={task.id}
                    className={`card card-compact row-between${
                      task.kind === 'break' || task.kind === 'sleep'
                        ? ' card-tint-mint'
                        : task.completed
                        ? ' card-tint-blue'
                        : ''
                    }`}
                  >
                    <div className="row" style={{ alignItems: 'flex-start', flex: '1 1 280px' }}>
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTaskDone(task.id)}
                        aria-label={`Mark ${task.title} complete`}
                        style={{ marginTop: 4, width: 18, height: 18 }}
                      />
                      <div className="stack-sm" style={{ gap: 3 }}>
                        <div className="row-wrap" style={{ gap: 6 }}>
                          <span className="badge badge-outline">#{idx + 1}</span>
                          <span className="badge badge-cobalt">{task.estimatedMinutes} min</span>
                          <span className="badge">{task.kind.replace('_', ' ')}</span>
                        </div>
                        <div
                          style={{
                            fontWeight: 750,
                            textDecoration: task.completed ? 'line-through' : 'none',
                          }}
                        >
                          {task.title}
                        </div>
                        <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                          {task.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="row-wrap">
                      {task.route && (
                        <Link to={task.route} className="btn btn-sm btn-primary">
                          Start →
                        </Link>
                      )}
                      {task.kind !== 'break' && task.kind !== 'sleep' && !task.completed && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => skipAndRecalculate(task.id)}
                        >
                          Skip & Replan
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
