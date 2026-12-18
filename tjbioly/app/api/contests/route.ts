import { NextResponse as R } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { supabase } from "@/lib/db";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

function hash(password: string, salt = randomBytes(16).toString("hex")) {
  return salt + ":" + scryptSync(password, salt, 32).toString("hex");
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return R.json({error:"Unauthorized"}, {status:401});
  const admin = new URL(request.url).searchParams.has("admin");
  if (admin && !user.roles.includes("officer")) return R.json({error:"Unauthorized"}, {status:403});
  const query = supabase.from("Contest").select(admin ? "*" : "id,topic,description,startAt,endAt,published");
  const {data,error} = await (admin ? query : query.eq("published",true)).order("startAt");
  if (error) return R.json({error:"Could not load contests"}, {status:500});
  const {data: attempts} = await supabase.from("ContestAttempt").select(admin ? "*,User(name,username)" : "contestId,submittedAt").match(admin ? {} : {userId:user.id});
  return R.json({contests: (data ?? []).map(row => { const {passwordHash, ...contest} = row as unknown as Record<string,unknown>; return {...contest, passwordProtected:!!passwordHash}; }), attempts});
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return R.json({error:"Unauthorized"}, {status:401});
  const body = await request.json();
  if (body.action === "save") {
    if (!user.roles.includes("officer")) return R.json({error:"Unauthorized"}, {status:403});
    const {id,topic,description,startAt,endAt,password,published,problems} = body;
    if (typeof topic !== "string" || !topic.trim() || !Number.isFinite(Date.parse(startAt)) || !(Date.parse(endAt)>Date.parse(startAt)) || !Array.isArray(problems) || !problems.length || problems.some(p => !p.prompt?.trim() || !Array.isArray(p.choices) || p.choices.length < 2 || p.choices.some((c:unknown)=>typeof c !== "string" || !c.trim()) || !Array.isArray(p.correctIndices) || !p.correctIndices.length || (!p.multiSelect && p.correctIndices.length !== 1) || p.correctIndices.some((i: number)=>!Number.isInteger(i)||i<0||i>=p.choices.length))) return R.json({error:"Enter a title, valid dates and complete questions with correct choices."},{status:400});
    const row = {topic,description,startAt,endAt,published:!!published,problems,...(typeof password === "string" && password ? {passwordHash:hash(password)} : password === null ? {passwordHash:null} : {})};
    if (id) {
      const {count,error} = await supabase.from("ContestAttempt").select("id",{count:"exact",head:true}).eq("contestId",id);
      if (error || count) return R.json({error:"Contest cannot be edited after attempts begin."},{status:409});
    }
    const {error} = await (id ? supabase.from("Contest").update(row).eq("id",id) : supabase.from("Contest").insert(row));
    return R.json(error ? {error:"Could not save contest"} : {success:true},{status:error?500:200});
  }
  const {data: contest} = await supabase.from("Contest").select("*").eq("id",body.id).maybeSingle();
  if (!contest?.published) return R.json({error:"Contest unavailable"},{status:404});
  const {data: attempt} = await supabase.from("ContestAttempt").select("*").eq("contestId",body.id).eq("userId",user.id).maybeSingle();
  if (attempt?.submittedAt) return R.json({submitted:true});
  const now = Date.now();
  if (body.action === "start") {
    if (now < Date.parse(contest.startAt) || now >= Date.parse(contest.endAt)) return R.json({error:"Contest is closed"},{status:400});
    if (!attempt && contest.passwordHash) {
      const candidate = hash(typeof body.password === "string" ? body.password : "",contest.passwordHash.split(":")[0]);
      if (!timingSafeEqual(Buffer.from(candidate),Buffer.from(contest.passwordHash))) return R.json({error:"Incorrect password"},{status:403});
    }
    if (!attempt) {
      const {error} = await supabase.from("ContestAttempt").upsert({contestId:body.id,userId:user.id},{onConflict:"contestId,userId",ignoreDuplicates:true});
      if (error) return R.json({error:"Could not start contest"},{status:500});
    }
    return R.json({topic:contest.topic,endAt:contest.endAt,problems:contest.problems.map(({prompt,choices,table,imageUrl,multiSelect}: {prompt:string;choices:string[];table?:string[][];imageUrl?:string;multiSelect?:boolean})=>({prompt,choices,table,imageUrl,multiSelect}))});
  }
  if (body.action !== "submit" || !attempt) return R.json({error:"Start the contest first"},{status:400});
  const answers = now <= Date.parse(contest.endAt) + 5000 ? body.answers ?? {} : {};
  const score = contest.problems.filter((p:{correctIndices:number[]},i:number)=>Array.isArray(answers[i]) && answers[i].length === p.correctIndices.length && p.correctIndices.every(c=>answers[i].includes(c))).length;
  const {error} = await supabase.from("ContestAttempt").update({answers,score,telemetry:body.telemetry ?? {},submittedAt:new Date().toISOString()}).eq("id",attempt.id).is("submittedAt",null);
  return R.json(error ? {error:"Could not submit contest"} : {submitted:true},{status:error?500:200});
}
