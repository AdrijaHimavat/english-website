import {cookies} from 'next/headers';
import {releasedLessons} from './released-lessons';
export async function guest(){
 const jar=await cookies();let values:number[]=[];
 try{const parsed=JSON.parse(jar.get('gm_lessons')?.value||'[]');if(Array.isArray(parsed))values=parsed}catch{}
 const rows=releasedLessons.map(({slug},i)=>({lesson_id:slug,percent:Math.max(0,Math.min(100,Number(values[i])||0))}));
 const done=rows.filter(r=>r.percent===100);
 function write(id:string,p:number){const r=rows.find(x=>x.lesson_id===id);if(!r)return;r.percent=p;jar.set('gm_lessons',JSON.stringify(rows.map(x=>x.percent)),{httpOnly:true,sameSite:'lax',secure:true,maxAge:31536000,path:'/'})}
 return {rows,done,write}
}