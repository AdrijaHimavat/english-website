import {publishedYouTubeLessons} from "./youtube-lessons";
export type ReleasedLesson={slug:string;title:string;module:number};
const baseLessons:ReleasedLesson[]=[
{slug:"introduction",title:"Introduction",module:1},
{slug:"menus-settings",title:"Instagram Menus and Settings",module:2},
{slug:"security",title:"Instagram Security",module:3},
{slug:"first-1000",title:"Starting from Zero to Your First 1,000 Followers",module:4},
{slug:"edits-app",title:"Edits App",module:5},
{slug:"golden-triangle",title:"The Golden Triangle of Instagram",module:6},
{slug:"algorithm",title:"Understanding the Instagram Algorithm",module:7},
{slug:"page-subject-identification",title:"Page Subject Identification",module:8},
{slug:"interaction-rules",title:"Interaction Rules",module:8},
{slug:"following-explore-architecture",title:"Following and Explore Architecture",module:8},
{slug:"interaction-techniques",title:"Interaction Techniques",module:8},
{slug:"health-score",title:"Health Score",module:9},
{slug:"bounce-rate",title:"Bounce Rate",module:9},
];
// Lessons published on YouTube follow the original 13, in course order.
export const releasedLessons:ReleasedLesson[]=[...baseLessons,...publishedYouTubeLessons.map(l=>({slug:l.slug,title:l.title,module:l.module}))];
