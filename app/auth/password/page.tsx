import {serverSupabase} from "@/lib/supabase-server";
import {redirect} from "next/navigation";
export const dynamic="force-dynamic";
export const metadata={title:"Change password | Grow Me",robots:{index:false}};
const studio="https://growme-studio-live-adrija.vercel.app/#/login";
async function change(form:FormData){
"use server";
const sb=await serverSupabase();
const {data:{user}}=await sb.auth.getUser();
if(!user||form.get("account")!==user.id)redirect("/auth/password?status=session");
const password=String(form.get("password")||"");
if(password.length<8||password!==form.get("repeat"))redirect("/auth/password?status=short");
const {error}=await sb.auth.updateUser({password});
if(error)redirect("/auth/password?status="+(error.code==="same_password"?"same":"failed"));
redirect("/auth/password?status=done");
}
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
const sb=await serverSupabase();
const {data:{user}}=await sb.auth.getUser();
const {status}=await searchParams;
const input={display:"block",border:"1px solid #cbc6dc",padding:14,borderRadius:8,width:"100%",marginTop:6};
return <div className="container" style={{maxWidth:520,padding:"64px 0 110px"}}><span className="eyebrow">GROW ME · ACADEMY & STUDIO</span><h1 style={{fontSize:38,margin:"16px 0"}}>Change password</h1>
{!user?<><p>Open this page in a browser where you are signed in to Academy. Otherwise, use Forgot password in Studio.</p><a href={studio} className="button">Open Studio</a></>:<>
<p>Signed in as <strong>{user.email}</strong></p><p style={{margin:"15px 0"}}>This password is shared by Academy and Studio.</p>
{status==="done"||status==="same"?<><p role="status">{status==="done"?"Password updated.":"That is already your current password."}</p><a className="button" href={studio}>Sign in to Studio →</a></>:<form action={change} style={{display:"grid",gap:16}}>
{status&&<p role="alert">{status==="short"?"Use at least 8 characters and make sure both entries match.":status==="session"?"Your session changed. Check the account above.":"Could not change your password. Try a different password or use Forgot password in Studio."}</p>}
<input type="hidden" name="account" value={user.id}/>
<label>New password<input type="password" autoComplete="new-password" name="password" minLength={8} required style={input}/></label>
<label>Repeat password<input type="password" autoComplete="new-password" name="repeat" minLength={8} required style={input}/></label>
<button className="button">Update password</button></form>}</>}</div>}
