import {supabaseUrl,supabaseKey} from "@/lib/supabase-env";
import {NextRequest,NextResponse} from "next/server";
import {createServerClient} from "@supabase/ssr";
import {outageAwareFetch} from "@/lib/supabase-outage";
export async function GET(req:NextRequest){const url=new URL(req.url);const code=url.searchParams.get("code");const res=NextResponse.redirect(new URL("/my-learning",url.origin));if(code){const sb=createServerClient(supabaseUrl,supabaseKey,{global:{fetch:outageAwareFetch().fetch},cookies:{getAll(){return req.cookies.getAll()},setAll(items: {name:string;value:string;options?:Record<string,unknown>}[]){items.forEach(({name,value,options})=>res.cookies.set(name,value,options))}}});const {error}=await sb.auth.exchangeCodeForSession(code);if(!error)return res;}return NextResponse.redirect(new URL("/auth?error=callback",url.origin))}
