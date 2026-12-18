"use client";
import {use, useState,useEffect,useRef,useCallback} from "react";
import {ArrowLeft,ArrowRight} from "lucide-react";
type Problem={prompt:string;choices:string[];multiSelect?:boolean;table?:string[][];imageUrl?:string};
type Detail={topic:string;endAt:string;problems:Problem[]};
export default function ContestPage({params}:{params:Promise<{id:string}>}){
 const {id}=use(params);
 const [password,setPassword]=useState("");
 const [detail,setDetail]=useState<Detail|null>(null);
 const [submitted,setSubmitted]=useState(false);
 const [error,setError]=useState("");
 const [index,setIndex]=useState(0);
 const [answers,setAnswers]=useState<Record<number,number[]>>({});
 const [now,setNow]=useState(Date.now());
 const busy=useRef(false);
 const telemetry=useRef({startedAt:0,violationCount:0,awayMs:0,copyCount:0,pasteCount:0});
 const away=useRef<number|null>(null);
 const submit=useCallback(async()=>{
 if(busy.current||!detail)return;busy.current=true;
 try{const r=await fetch("/api/contests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action:"submit",answers,telemetry:{...telemetry.current,awayMs:telemetry.current.awayMs+(away.current===null?0:Date.now()-away.current),durationMs:Date.now()-telemetry.current.startedAt}})});const d=await r.json();if(r.ok){setSubmitted(true);sessionStorage.removeItem(`contest-${id}`);}else setError(d.error);}catch{setError("Could not submit. Try again.");}finally{busy.current=false;}
 },[id,answers,detail]);
 useEffect(()=>{if(!detail||submitted)return;const timer=setInterval(()=>setNow(Date.now()),250);const visibility=()=>{if(document.hidden&&away.current===null){away.current=Date.now();telemetry.current.violationCount++;}else if(!document.hidden&&away.current!==null){telemetry.current.awayMs+=Date.now()-away.current;away.current=null;}};const copy=()=>telemetry.current.copyCount++;const paste=()=>telemetry.current.pasteCount++;document.addEventListener("visibilitychange",visibility);document.addEventListener("copy",copy);document.addEventListener("paste",paste);return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",visibility);document.removeEventListener("copy",copy);document.removeEventListener("paste",paste);};},[detail,submitted]);
 useEffect(()=>{if(detail&&!submitted&&now>=Date.parse(detail.endAt))void submit();},[detail,submitted,now,submit]);
 useEffect(()=>{if(detail&&!submitted)sessionStorage.setItem(`contest-${id}`,JSON.stringify(answers));},[answers,detail,id,submitted]);
 const start=async(e:React.FormEvent)=>{e.preventDefault();const r=await fetch("/api/contests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action:"start",password})});const d=await r.json();if(!r.ok)return setError(d.error);if(d.submitted)return setSubmitted(true);telemetry.current.startedAt=Date.now();try{setAnswers(JSON.parse(sessionStorage.getItem(`contest-${id}`)??"{}"));}catch{}setDetail(d);setError("");};
 if(submitted)return <div className="pt-28 text-center min-h-screen">Contest submitted. Thank you!</div>;
 if(!detail)return <form onSubmit={start} className="pt-28 min-h-screen max-w-md mx-auto px-4 space-y-4"><h1 className="text-xl font-semibold">Enter contest</h1><p className="text-sm text-neutral-500">Enter the contest password if required. Activity during the contest, including tab changes and copy/paste events, is recorded.</p><input type="password" placeholder="Password" className="border p-2 w-full" value={password} onChange={e=>setPassword(e.target.value)}/><button className="bg-sage px-4 py-2 text-sm">Start contest</button>{error&&<p className="text-red-600">{error}</p>}</form>;
 const p=detail.problems[index], remaining=Math.max(0,Math.ceil((Date.parse(detail.endAt)-now)/1000));
 return <div className="fixed inset-0 z-[60] bg-white flex flex-col px-4 sm:px-8"><header className="flex justify-between items-center border-b py-4"><h1 className="font-semibold">{detail.topic}</h1><span className="text-sm text-neutral-500 tabular-nums">{Math.floor(remaining/3600)}:{String(Math.floor(remaining/60)%60).padStart(2,"0")}:{String(remaining%60).padStart(2,"0")} remaining</span></header><main className="flex-1 overflow-y-auto max-w-3xl w-full mx-auto py-6"><p className="text-sm text-neutral-500 mb-4">Question {index+1} of {detail.problems.length}</p><p className="whitespace-pre-wrap">{p.prompt}</p>{p.imageUrl&&<img src={p.imageUrl} alt="Question figure" className="max-h-56 max-w-full my-3"/>}{p.table&&<table className="my-3 border-collapse text-sm">{p.table.map((row,i)=><tbody key={i}><tr>{row.map((c,j)=><td key={j} className="border border-neutral-300 p-2">{c}</td>)}</tr></tbody>)}</table>}{p.multiSelect&&<p className="text-sm text-neutral-500 mt-3">Select all that apply.</p>}<div className="space-y-2 mt-4">{p.choices.map((c,i)=><button key={i} aria-pressed={!!answers[index]?.includes(i)} className={`w-full text-left border p-3 ${answers[index]?.includes(i)?"border-sage bg-[#edf3e8]":"border-neutral-300"}`} onClick={()=>setAnswers(a=>({...a,[index]:p.multiSelect?(a[index]?.includes(i)?a[index].filter(j=>j!==i):[...(a[index]??[]),i]):[i]}))}>{c}</button>)}</div>{error&&<p className="text-red-600 mt-3">{error}</p>}</main><footer className="border-t py-4 flex justify-between items-center max-w-3xl w-full mx-auto"><button aria-label="Previous question" disabled={!index} onClick={()=>setIndex(i=>i-1)} className="border p-2 disabled:opacity-30"><ArrowLeft/></button><span className="text-sm text-neutral-500">{Object.values(answers).filter(a=>a.length).length} answered</span>{index<detail.problems.length-1?<button aria-label="Next question" onClick={()=>setIndex(i=>i+1)} className="border p-2"><ArrowRight/></button>:<button onClick={()=>void submit()} className="bg-sage px-4 py-2">Submit</button>}</footer></div>;
}
