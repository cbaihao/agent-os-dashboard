import fs from "fs";
import path from "path";

export default function Dashboard() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d: any = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "data.json"), "utf-8"));

  const STATUS_COLOR: Record<string, string> = {
    active: "bg-green-900 text-green-300 border border-green-700",
    approaching_trigger: "bg-yellow-900 text-yellow-300 border border-yellow-700",
    monitoring: "bg-blue-900 text-blue-300 border border-blue-700",
    partially_played_out: "bg-orange-900 text-orange-300 border border-orange-700",
    background: "bg-zinc-800 text-zinc-400 border border-zinc-600",
    vetoed: "bg-red-900 text-red-300 border border-red-700",
  };
  const PB: Record<string, string> = { P1: "border-l-4 border-red-500", P2: "border-l-4 border-yellow-500", P3: "border-l-4 border-zinc-600" };
  const PBadge: Record<string, string> = { P1: "bg-red-900 text-red-300", P2: "bg-yellow-900 text-yellow-300", P3: "bg-zinc-800 text-zinc-400" };

  const queue = (d.human_queue ?? []) as Array<{priority:string;title:string;why?:string;time_min?:number;deadline?:string}>;
  const tasks = [...queue.filter(t=>t.priority==="P1"), ...queue.filter(t=>t.priority==="P2"), ...queue.filter(t=>t.priority==="P3")];

  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-start justify-between mb-10">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Agent OS</h1>
          <p className="text-zinc-500 text-sm mt-1">
            {d.session_count} sessions · updated {new Date(d.generated_at).toLocaleString("en-US",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Current focus</p>
          <p className="text-white font-bold text-lg capitalize">{d.current_priority}</p>
        </div>
      </div>

      {/* Next session */}
      {d.next_session_instruction && (
        <div className="mb-8 bg-zinc-900 border border-zinc-700 rounded-lg p-4">
          <p className="text-xs text-zinc-500 uppercase tracking-wide mb-1">Next session</p>
          <p className="text-zinc-300 text-sm">{d.next_session_instruction}</p>
        </div>
      )}

      {/* Human tasks */}
      {tasks.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Human Tasks — {tasks.length} pending</h2>
          <div className="space-y-2">
            {tasks.map((task, i) => (
              <div key={i} className={`bg-zinc-900 rounded-lg p-4 ${PB[task.priority]??""}`}>
                <div className="flex items-center gap-3 mb-1">
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${PBadge[task.priority]??""}`}>{task.priority}</span>
                  <span className="text-white text-sm font-medium">{task.title}</span>
                  {task.time_min && <span className="text-zinc-500 text-xs ml-auto">~{task.time_min}min</span>}
                </div>
                {task.why && <p className="text-zinc-400 text-xs mt-1">{task.why}</p>}
                {task.deadline && task.deadline !== "none" && <p className="text-zinc-500 text-xs mt-1">Deadline: {task.deadline}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Theses */}
      <div className="mb-8">
        <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Investment Theses</h2>
        <div className="space-y-3">
          {(d.theses??[]).map((t: {id:string;name:string;status:string;status_note?:string;action?:string;last_checked?:string;james_veto?:boolean}) => (
            <div key={t.id} className={`bg-zinc-900 rounded-lg p-4 ${t.james_veto?"opacity-40":""}`}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <span className="text-white font-medium text-sm">{t.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded font-semibold uppercase tracking-wide ${STATUS_COLOR[t.status]??"bg-zinc-800 text-zinc-400"}`}>
                  {t.status.replace(/_/g," ")}
                </span>
              </div>
              {t.status_note && <p className="text-zinc-400 text-xs mb-2">{t.status_note}</p>}
              {t.action && <p className="text-zinc-500 text-xs">→ {t.action}</p>}
              {t.last_checked && <p className="text-zinc-600 text-xs mt-2">Checked {t.last_checked}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Capital */}
      {d.james?.current_allocation && (
        <div className="mb-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Capital Allocation</h2>
          <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-4">
            <p className="text-zinc-300 text-sm">{d.james.current_allocation}</p>
            {d.james.capital_to_deploy && <p className="text-zinc-500 text-xs mt-1">Total: ${Number(d.james.capital_to_deploy).toLocaleString()}</p>}
          </div>
        </div>
      )}

      {/* Sessions */}
      <div className="mb-8">
        <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Recent Sessions</h2>
        <div className="space-y-2">
          {(d.recent_sessions??[]).slice(0,5).map((s: {session_id:string;team:string;tasks_completed?:string[];flags?:string[]}, i: number) => (
            <div key={i} className="bg-zinc-900 rounded-lg p-3">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-zinc-400 text-xs font-mono">{s.session_id}</span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 capitalize">{s.team}</span>
                {s.team==="error" && <span className="text-xs text-red-400">●</span>}
              </div>
              {(s.tasks_completed??[]).slice(0,3).map((t,j)=><p key={j} className="text-zinc-400 text-xs">· {t}</p>)}
              {(s.flags??[]).length>0 && s.flags![0] && <p className="text-yellow-600 text-xs mt-1">⚠ {s.flags![0]}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Artifacts */}
      {(d.artifacts??[]).length>0 && (
        <div className="mb-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Artifacts</h2>
          <div className="grid grid-cols-2 gap-2">
            {(d.artifacts as Array<{team:string;file:string}>).map((a,i)=>(
              <div key={i} className="bg-zinc-900 rounded p-3">
                <p className="text-xs text-zinc-500 uppercase mb-1">{a.team}</p>
                <p className="text-zinc-300 text-xs truncate">{a.file}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-zinc-700 text-xs text-center mt-8">agent-os · auto-updated on each session</p>
    </main>
  );
}
