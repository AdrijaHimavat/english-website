import {LessonTracker} from "@/components/lesson-tracker";
import Link from "next/link";
import {notFound} from "next/navigation";
import type {Metadata} from "next";
import {ArrowLeft,ArrowRight,BookOpen,CheckCircle2,ExternalLink} from "lucide-react";
import {publishedYouTubeLessons} from "@/lib/youtube-lessons";
import {instagramModules} from "@/lib/instagram-modules";
import {lessonPath,syllabus} from "@/lib/lesson-links";

// One page per course lesson published on YouTube. Lessons not yet public have no page.
export const dynamicParams=false;
export function generateStaticParams(){return publishedYouTubeLessons.map(l=>({lesson:l.slug}))}
const find=(slug:string)=>publishedYouTubeLessons.find(l=>l.slug===slug);

export async function generateMetadata({params}:{params:Promise<{lesson:string}>}):Promise<Metadata>{
 const l=find((await params).lesson);
 return l?{title:l.title,description:l.summary,alternates:{canonical:lessonPath(l.slug)}}:{};
}

export default async function YouTubeLessonPage({params}:{params:Promise<{lesson:string}>}){
 const l=find((await params).lesson);
 if(!l)notFound();
 const siblings=(syllabus[l.module-1]?.lessons??[]).filter(x=>x.slug);
 const here=siblings.findIndex(x=>x.slug===l.slug);
 // Up to six lessons around this one, starting with the one before it.
 const from=Math.max(0,Math.min(here-1,siblings.length-6));
 const topic=instagramModules[l.module-1]?.title??"";
 return <section className="container" style={{padding:"55px 0 100px",maxWidth:980}}>
  <Link href="/courses" style={{display:"inline-flex",alignItems:"center",gap:8}}><ArrowLeft size={15}/> All course topics</Link>
  <span className="eyebrow" style={{display:"block",marginTop:32}}>MODULE {String(l.module).padStart(2,"0")} · {topic.toUpperCase()} · FREE LESSON</span>
  <h1 style={{fontSize:"clamp(36px,5vw,58px)",margin:"15px 0"}}>{l.title}</h1>
  <p style={{fontSize:17,lineHeight:1.8,color:"#625c70",marginBottom:30}}>{l.summary}</p>
  <div style={{background:"#18132c",borderRadius:12,overflow:"hidden",aspectRatio:"16/9"}}>
   <iframe title={`${l.title} video lesson`} src={`https://www.youtube-nocookie.com/embed/${l.youtubeId}?rel=0&enablejsapi=1`} allow="autoplay; fullscreen" allowFullScreen loading="lazy" style={{width:"100%",height:"100%",border:0}}/>
  </div>
  <LessonTracker slug={l.slug}/>
  <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:14,marginTop:15,color:"#625c70",fontSize:13}}>
   <span>Free lesson</span>
   <a href={`https://www.youtube.com/watch?v=${l.youtubeId}`} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",gap:6}}>Watch on YouTube <ExternalLink size={14}/></a>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:35,marginTop:55}}>
   <div><span className="eyebrow">IN THIS TOPIC</span><h2 style={{fontSize:32,margin:"10px 0 14px"}}>{topic}</h2>
    <ol className="gm-siblings" start={from+1}>{siblings.slice(from,from+6).map((x,i)=><li key={x.slug}><Link href={lessonPath(x.slug!)} aria-current={x.slug===l.slug?"page":undefined}><b>{from+i+1}</b><span>{x.title}</span></Link></li>)}</ol>
    <p style={{fontSize:13,color:"#625c70"}}>{siblings.length} {siblings.length===1?"lesson":"lessons"} ready in this topic</p></div>
   <div style={{background:"#f4f1ff",padding:26,borderRadius:12}}><BookOpen size={24} color="#4f4576"/>
    <h3 style={{fontSize:23,margin:"13px 0"}}>{l.points.length?"What you'll learn":"Your next step"}</h3>
    {(l.points.length?l.points:["Watch the lesson and apply what you have learned to your Instagram strategy."]).map(p=><p key={p} style={{display:"flex",gap:10,alignItems:"start",lineHeight:1.6,fontSize:14,marginBottom:13}}><CheckCircle2 size={18} color="#685e90" style={{flexShrink:0,marginTop:2}}/>{p}</p>)}
   </div>
  </div>
  <div style={{borderTop:"1px solid #ebe6f8",marginTop:55,paddingTop:30}}><Link href="/courses" className="button">All course topics <ArrowRight size={16}/></Link></div>
 </section>;
}
