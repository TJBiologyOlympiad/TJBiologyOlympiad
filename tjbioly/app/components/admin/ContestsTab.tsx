"use client";
import { useEffect, useState } from "react";
import { formatTime, flagged } from "./activity";

type Problem = {prompt:string; choices:string[]; correctIndices:number[]; multiSelect:boolean; table?:string[][]; imageUrl?:string};
type Contest = {id?:number;topic:string;description:string;startAt:string;endAt:string;published:boolean;passcode?:string|null;passwordProtected?:boolean;problems:Problem[]};
type Attempt = {id:number;contestId:number;User?:{name:string;username:string};userId:number;score:number|null;startedAt:string;submittedAt:string|null;telemetry:Record<string,number>;answers:Record<string,number[]>};
const problem = ():Problem => ({prompt:"",choices:["",""],correctIndices:[0],multiSelect:false});
const empty = ():Contest => ({topic:"",description:"",startAt:"",endAt:"",published:false,problems:[problem()]});
const field = "border border-neutral-300 px-2 py-1.5 text-sm";
export default function ContestsTab() {
  const [form,setForm] = useState(empty);
  const [password,setPassword] = useState("");
  const [passwordChanged,setPasswordChanged] = useState(false);
  const [contests,setContests] = useState<Contest[]>([]);
  const [attempts,setAttempts] = useState<Attempt[]>([]);
  const [error,setError] = useState("");
  const refresh = () => fetch("/api/contests?admin").then(r=>r.json()).then(d=>{setContests(d.contests ?? []);setAttempts(d.attempts ?? []);setError(d.error ?? "");});
  useEffect(()=>{void refresh();},[]);
  const update = (i:number,patch:Partial<Problem>) => setForm(f=>({...f,problems:f.problems.map((p,j)=>j===i?{...p,...patch}:p)}));
  const save = async (e:React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/contests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,startAt:new Date(form.startAt).toISOString(),endAt:new Date(form.endAt).toISOString(),password:form.id && !passwordChanged ? undefined : password,action:"save"})});
    const d = await r.json();
    if (!r.ok) return setError(d.error);
    setForm(empty());setPassword("");setPasswordChanged(false);void refresh();
  };
  const deleteContest = async (contest: Contest) => {
    if (!window.confirm(`Delete "${contest.topic}" and all its attempt records?`)) return;
    try {
      const response = await fetch(`/api/contests?id=${contest.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) return setError(data.error);
      if (form.id === contest.id) { setForm(empty()); setPassword(""); setPasswordChanged(false); }
      await refresh();
    } catch { setError("Could not delete contest"); }
  };
  const local = (date:string) => {const d = new Date(date);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
  return <div className="space-y-6">
    <form onSubmit={save} className="border border-neutral-200 p-4 space-y-4">
      <h2 className="font-medium">{form.id?"Edit contest":"Create contest"}</h2>
      <input required className={field+" w-full"} placeholder="Topic" value={form.topic} onChange={e=>setForm({...form,topic:e.target.value})}/>
      <textarea className={field+" w-full"} placeholder="Instructions" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
      <div className="flex flex-wrap gap-3">
        <label className="text-sm">Start time<input required type="datetime-local" className={field+" block"} value={form.startAt} onChange={e=>setForm({...form,startAt:e.target.value})}/></label>
        <label className="text-sm">End time<input required type="datetime-local" className={field+" block"} value={form.endAt} onChange={e=>setForm({...form,endAt:e.target.value})}/></label>
        <label className="text-sm">Passcode<input type="text" autoComplete="off" className={field+" block"} value={password} onChange={e=>{setPassword(e.target.value);setPasswordChanged(true);}}/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={e=>setForm({...form,published:e.target.checked})}/>Published</label>
      </div>
      {form.problems.map((p,i)=><div key={i} className="border border-neutral-200 p-3 space-y-2">
        <textarea required className={field+" w-full"} placeholder={`Question ${i+1}`} value={p.prompt} onChange={e=>update(i,{prompt:e.target.value})}/>
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={p.multiSelect} onChange={e=>update(i,{multiSelect:e.target.checked,correctIndices:[p.correctIndices[0]??0]})}/>Multiple correct choices</label>
        {p.choices.map((c,j)=><div key={j} className="flex items-center gap-2"><input type={p.multiSelect?"checkbox":"radio"} name={`correct-${i}`} checked={p.correctIndices.includes(j)} onChange={()=>update(i,{correctIndices:p.multiSelect?(p.correctIndices.includes(j)?p.correctIndices.filter(k=>k!==j):[...p.correctIndices,j]):[j]})}/><input required className={field+" flex-1"} value={c} placeholder={`Choice ${j+1}`} onChange={e=>update(i,{choices:p.choices.map((v,k)=>k===j?e.target.value:v)})}/></div>)}
        <div className="flex flex-wrap gap-3 text-sm">
          <button type="button" onClick={()=>update(i,{choices:[...p.choices,""]})}>Add choice</button>
          <button type="button" onClick={()=>update(i,{table:[["",""],["",""]]})}>Add table</button>
          <label className="cursor-pointer">Add image<input type="file" accept="image/*" hidden onChange={async e=>{const file=e.target.files?.[0];if(!file)return;const fd=new FormData();fd.append("file",file);const r=await fetch("/api/potw/admin/upload",{method:"POST",body:fd});const d=await r.json();if(r.ok) update(i,{imageUrl:d.url});else setError(d.error);}}/></label>
          <button type="button" onClick={()=>setForm({...form,problems:form.problems.filter((_,j)=>i!==j)})}>Remove question</button>
        </div>
        {p.imageUrl && <img src={p.imageUrl} alt="Question figure" className="max-h-40"/>}
        {p.table && <div className="space-y-2 overflow-x-auto"><table><tbody>{p.table.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c}><input className={field+" w-28"} value={cell} onChange={e=>update(i,{table:p.table!.map((row,j)=>row.map((v,k)=>j===r&&k===c?e.target.value:v))})}/></td>)}</tr>)}</tbody></table><div className="flex gap-3 text-sm"><button type="button" onClick={()=>update(i,{table:[...p.table!,p.table![0].map(()=>"")]})}>Add row</button><button type="button" onClick={()=>update(i,{table:p.table!.map(row=>[...row,""])})}>Add column</button><button type="button" onClick={()=>update(i,{table:undefined})}>Remove table</button></div></div>}
      </div>)}
      <button type="button" className={field} onClick={()=>setForm({...form,problems:[...form.problems,problem()]})}>Add question</button>
      <button className="ml-3 bg-sage px-3 py-2 text-sm font-medium">Save contest</button>
      {error&&<p className="text-red-600 text-sm">{error}</p>}
    </form>
    {contests.map(c => {
      const activity = attempts.filter(a => a.contestId === c.id).sort((a,b) =>
        (b.score ?? -1) - (a.score ?? -1) || (a.telemetry.durationMs ?? 0) - (b.telemetry.durationMs ?? 0)
      );
      return (
        <section key={c.id} className="border border-neutral-200 p-4 space-y-3">
          <div className="flex justify-between items-center gap-3">
            <h3 className="font-medium">{c.topic}</h3>
            <div className="flex gap-2">
              <button className={field} onClick={() => {
                setForm({...c,startAt:local(c.startAt),endAt:local(c.endAt)});
                setPassword(c.passcode ?? "");
                setPasswordChanged(false);
              }}>Edit</button>
              <button className={field+" text-red-600 hover:border-red-400"} onClick={() => void deleteContest(c)}>Delete</button>
            </div>
          </div>
          <p className="text-sm text-neutral-500">{new Date(c.startAt).toLocaleString()} – {new Date(c.endAt).toLocaleString()}</p>
          <p className="text-sm text-neutral-600">Passcode: <span className="font-mono">{c.passcode || (c.passwordProtected ? "Previously set (unavailable)" : "None")}</span></p>
          <details>
            <summary className="cursor-pointer text-sm">Review activity ({activity.length})</summary>
            <div className="mt-4 space-y-4">
              <div>
                <h4 className="font-semibold text-neutral-900">Review activity · {c.topic}</h4>
                <p className="mt-1 text-xs text-neutral-500">Red flags: 2+ tab switches, 30+ seconds away, or any copy/paste.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead><tr className="border-b text-xs text-neutral-500">
                    <th className="py-2 pr-3">Member</th><th className="pr-3">Score</th><th className="pr-3">Time taken</th>
                    <th className="pr-3">Tab switches</th><th className="pr-3">Time away</th><th className="pr-3">Copy / paste</th><th>Answers</th>
                  </tr></thead>
                  <tbody>{activity.map(a => {
                    const telemetry = {
                      violationCount: a.telemetry.violationCount ?? 0,
                      awayMs: a.telemetry.awayMs ?? 0,
                      copyCount: a.telemetry.copyCount ?? 0,
                      pasteCount: a.telemetry.pasteCount ?? 0,
                    };
                    const duration = a.submittedAt
                      ? Math.max(0, Math.min(Date.parse(a.submittedAt), Date.parse(c.endAt)) - Date.parse(a.startedAt))
                      : Math.max(0, Math.min(Date.now(), Date.parse(c.endAt)) - Date.parse(a.startedAt));
                    return <tr key={a.id} className={`border-b border-neutral-100 ${flagged(telemetry) ? "text-red-600 font-medium" : "text-neutral-700"}`}>
                      <td className="py-2 pr-3">{a.User?.name || a.User?.username || `User ${a.userId}`}</td>
                      <td className="pr-3">{a.submittedAt ? `${a.score}/${c.problems.length}` : "In progress"}</td>
                      <td className="pr-3">{formatTime(duration)}</td>
                      <td className="pr-3">{telemetry.violationCount}</td>
                      <td className="pr-3">{formatTime(telemetry.awayMs)}</td>
                      <td className="pr-3">{telemetry.copyCount} / {telemetry.pasteCount}</td>
                      <td><details><summary className="cursor-pointer underline underline-offset-2">View</summary>{Object.entries(a.answers).map(([i, v]) => <p key={i}>Question {Number(i)+1}: {v.map(n => n+1).join(", ")}</p>)}</details></td>
                    </tr>;
                  })}</tbody>
                </table>
                {!activity.length && <p className="py-4 text-sm text-neutral-500">No attempts yet.</p>}
              </div>
            </div>
          </details>
        </section>
      );
    })}
  </div>;
}
