import {youtubeLessons} from "./youtube-lessons";
export type LessonVideo = {title:string;videoUrl:string|null};
export const instagramModules:{title:string;lessons:LessonVideo[]}[] = [
  {
    "title": "Introduction",
    "lessons": [
      {
        "title": "Introduction",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Instagram Menus and Settings",
    "lessons": [
      {
        "title": "Instagram Menus and Settings",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Instagram Security",
    "lessons": [
      {
        "title": "Instagram Security",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Starting from Zero to Your First 1,000 Followers",
    "lessons": [
      {
        "title": "Starting from Zero to Your First 1,000 Followers",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Edits App",
    "lessons": [
      {
        "title": "Edits App",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Instagram Success Triangle",
    "lessons": [
      {
        "title": "Audience, Content, and Algorithm",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Instagram Algorithm",
    "lessons": [
      {
        "title": "Understanding the Instagram Algorithm",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Suggest Signals",
    "lessons": [
      {
        "title": "Page Subject Identification",
        "videoUrl": null
      },
      {
        "title": "Interaction Rules",
        "videoUrl": null
      },
      {
        "title": "Following and Explore Architecture",
        "videoUrl": null
      },
      {
        "title": "Interaction Techniques",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Rank Score",
    "lessons": [
      {
        "title": "Health Score",
        "videoUrl": null
      },
      {
        "title": "Bounce Rate",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Content Optimization",
    "lessons": [
      {
        "title": "Content Optimization",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Explore Path",
    "lessons": [
      {
        "title": "Explore Path",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Content Strategy",
    "lessons": [
      {
        "title": "Content Strategy",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Professional Post Creation",
    "lessons": [
      {
        "title": "Professional Post Creation",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Content SEO",
    "lessons": [
      {
        "title": "Content SEO",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Location",
    "lessons": [
      {
        "title": "Location",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Tags and Mentions",
    "lessons": [
      {
        "title": "Tags and Mentions",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Prompts",
    "lessons": [
      {
        "title": "Prompts",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Audience Surveys",
    "lessons": [
      {
        "title": "Audience Surveys",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Posting Frequency",
    "lessons": [
      {
        "title": "Posting Frequency",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Posting Times",
    "lessons": [
      {
        "title": "Posting Times",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Post Types",
    "lessons": [
      {
        "title": "Post Types",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Trial Reels",
    "lessons": [
      {
        "title": "Trial Reels",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Stories",
    "lessons": [
      {
        "title": "Stories",
        "videoUrl": null
      }
    ]
  },
  {
    "title": "Profile Optimization: Online Shops",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Bloggers",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Service Businesses",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Educational Pages",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Artists & Creatives",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Comedy Creators",
    "lessons": []
  },
  {
    "title": "Profile Optimization: Facts Pages",
    "lessons": []
  }
];

// Topics covered by the YouTube lessons list their real lessons.
instagramModules.forEach((m,i)=>{const ls=youtubeLessons.filter(l=>l.module===i+1);if(ls.length)m.lessons=ls.map(l=>({title:l.title,videoUrl:l.youtubeId?`https://www.youtube.com/watch?v=${l.youtubeId}`:null}))});
