#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const AGENT_OS = path.resolve(__dirname, "../../agent-os");
const OUT = path.resolve(__dirname, "../public/data.json");

function readJson(f) { try { return JSON.parse(fs.readFileSync(f,"utf-8")); } catch { return null; } }

function parseQueue(f) {
  try {
    const blocks = fs.readFileSync(f,"utf-8").split(/\n## /);
    return blocks.flatMap(b => {
      const p = b.match(/^\[(P[123])\]/);
      const time = b.match(/~(\d+)min/);
      const title = b.match(/\|\s*(.+)/);
      const why = b.match(/\*\*Why:\*\*\s*(.+)/);
      const dl = b.match(/\*\*Deadline:\*\*\s*(.+)/);
      return p && title ? [{ priority: p[1], time_min: time ? parseInt(time[1]) : null, title: title[1].trim(), why: why?.[1]?.trim()||"", deadline: dl?.[1]?.trim()||"none" }] : [];
    });
  } catch { return []; }
}

function parseLog(f) {
  try {
    return fs.readFileSync(f,"utf-8").trim().split("\n").filter(Boolean)
      .map(l=>{ try{return JSON.parse(l);}catch{return null;} }).filter(Boolean).slice(-10).reverse();
  } catch { return []; }
}

function readArtifacts() {
  const dir = path.join(AGENT_OS,"outputs");
  const out = [];
  try { for (const team of fs.readdirSync(dir)) { const td=path.join(dir,team); if(fs.statSync(td).isDirectory()) for(const f of fs.readdirSync(td)) out.push({team,file:f}); } } catch {}
  return out.slice(-15);
}

const s = readJson(path.join(AGENT_OS,"state/system.json"));
if (!s) { console.error("Cannot read system.json"); process.exit(1); }

const data = {
  generated_at: new Date().toISOString(),
  current_priority: s.current_priority,
  next_session_instruction: s.next_session_instruction,
  session_count: s.session_count ?? 0,
  theses: (s.theses??[]).map(t=>({id:t.id,name:t.name,status:t.status,status_note:t.status_note,action:t.action,last_checked:t.last_checked,james_veto:t.james_veto})),
  human_queue: parseQueue(path.join(AGENT_OS,"state/human_queue.md")),
  recent_sessions: parseLog(path.join(AGENT_OS,"state/session_log.jsonl")),
  effectiveness: s.effectiveness ?? {},
  artifacts: readArtifacts(),
  james: { capital_to_deploy: s.james?.capital_to_deploy, current_allocation: s.james?.current_allocation ?? null },
};

fs.mkdirSync(path.dirname(OUT),{recursive:true});
fs.writeFileSync(OUT, JSON.stringify(data,null,2));
console.log("[sync] data.json written");

try {
  execSync("git add public/data.json", {cwd:path.resolve(__dirname,".."), stdio:"pipe"});
  execSync(`git commit -m "sync: ${new Date().toISOString().slice(0,16)}"`, {cwd:path.resolve(__dirname,".."), stdio:"pipe"});
  execSync("git push origin main", {cwd:path.resolve(__dirname,".."), stdio:"pipe"});
  console.log("[sync] pushed");
} catch(e) {
  console.log("[sync] git:", e.message?.split("\n")[0] ?? "no changes");
}
