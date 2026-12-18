"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
type Contest = {id:number;topic:string;description:string;startAt:string;endAt:string};
export default function ActiveContests({all=false}:{all?:boolean}) {
 const [contests,setContests]=useState<Contest[]>([]);
 const [submitted,setSubmitted]=useState<number[]>([]);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{const load=()=>fetch("/api/contests").then(r=>r.json()).then(d=>{setContests(d.contests??[]);setSubmitted((d.attempts??[]).filter((a:{submittedAt:string})=>a.submittedAt).map((a:{contestId:number})=>a.contestId));}).catch(()=>{});void load();const timer=setInterval(()=>{setNow(Date.now());void load();},30000);return()=>clearInterval(timer);},[]);
 const visible=contests.filter(c=>all||(Date.parse(c.startAt)<=now&&now<Date.parse(c.endAt)));
 if(!visible.length)return all?<p className="text-sm text-neutral-500">No contests available.</p>:null;
 return <section className="space-y-3"><h2 className="text-xl font-semibold">Contests</h2>{visible.map(c=><div key={c.id} className="border border-neutral-200 p-4 flex justify-between gap-4"><div><h3 className="font-medium">{c.topic}</h3><p className="text-sm text-neutral-500">{c.description}</p><p className="text-xs text-neutral-500 mt-2">Ends {new Date(c.endAt).toLocaleString()}</p></div>{submitted.includes(c.id)?<span className="text-sm">Submitted</span>:Date.parse(c.startAt)>now?<span className="text-sm">Upcoming</span>:Date.parse(c.endAt)<=now?<span className="text-sm">Closed</span>:<Link href={`/contests/${c.id}`} className="text-sm self-center border border-neutral-300 px-3 py-2">Enter contest</Link>}</div>)}</section>;
}
