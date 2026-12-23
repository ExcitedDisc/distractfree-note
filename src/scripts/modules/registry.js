// Optional features. eager modules load at start; the rest load the first time they are used.
// off:true marks heavy modules, which stay off until the user turns them on.
import { Code, Sigma, GraduationCap, Sparkles, FileText, Image, Link, Columns3, LockKeyhole, HardDrive, AppWindow, Quote, SearchCheck, Waypoints, Layers, GitCompare, Keyboard } from 'lucide';

export const CATS={store:'Storage and privacy',write:'Writing and notes',study:'Study',stem:'Maths and science',dev:'Programming',media:'Media',io:'Import and export',ai:'AI'};
export const MODS={
  backup:{cat:'store',i:HardDrive,n:'Storage and backups',d:'Automatic backups to a folder, encrypted backups and space used',kb:3,eager:true,load:()=>import('./backup.js')},
  vault:{cat:'store',i:LockKeyhole,n:'Encrypted notes',d:'Lock chosen notes with a password. Locks itself when you’re away',kb:3,cmds:[['Encrypt or decrypt this note','password','toggle']],load:()=>import('./vault.js')},
  links:{cat:'write',i:Link,n:'Links and tags',d:'[[Note links]], what links here, unlinked mentions, embedded notes and #tags',kb:7,eager:true,cmds:[['Show part of another note here','embed','embed']],slash:[['Embed a note','![[note]]','embed']],load:()=>import('./links.js')},
  tabs:{cat:'write',i:AppWindow,n:'Tabs and split view',d:'Keep several notes open, or read one beside another',kb:3,eager:true,cmds:[['Open a note in a new tab','','newTab'],['Next tab','','next'],['Close this tab','','close'],['Open a note beside this one','split view','beside']],load:()=>import('./tabs.js')},
  search:{cat:'write',i:SearchCheck,n:'Smart search',d:'Finds notes despite typos, and spots duplicate notes',kb:20,cmds:[['Find duplicate notes','','duplicates']],load:()=>import('./search.js')},
  cite:{cat:'write',i:Quote,n:'Footnotes and citations',d:'Numbered footnotes, with Harvard, APA and MLA references',kb:3,cmds:[['Insert footnote','','footnote'],['Insert citation','Harvard, APA, MLA','citation']],slash:[['Footnote','','footnote'],['Citation','Harvard, APA, MLA','citation']],load:()=>import('./cite.js')},
  spaces:{cat:'write',i:Layers,n:'Workspaces and bulk editing',d:'Separate sets of notes, and changes to many notes at once',kb:7,eager:true,cmds:[['Workspaces','switch or create','manage'],['Edit several notes at once','move, tag, trash','bulk']],load:()=>import('./spaces.js')},
  compare:{cat:'write',i:GitCompare,n:'Compare versions',d:'Shows what changed between versions, notes or code blocks',kb:12,cmds:[['Compare notes or code','side by side','openCompare']],load:()=>import('./compare.js')},
  keys:{cat:'write',i:Keyboard,n:'Custom shortcuts',d:'Choose your own keys for any command',kb:3,cmds:[['Change keyboard shortcuts','','openKeys']],load:()=>import('./keys.js')},
  graph:{cat:'write',i:Waypoints,n:'Knowledge graph',d:'A map of how your notes link together',kb:430,off:true,cmds:[['Knowledge graph','','openGraph']],load:()=>import('./graph.js')},
  board:{cat:'write',i:Columns3,n:'Board view',d:'Shows a table as cards you can drag between columns',kb:2,load:()=>import('./board.js')},
  exam:{cat:'study',i:GraduationCap,n:'Exam practice',d:'Word-count badges, self-test and question templates',kb:1,eager:true,load:()=>import('./exam.js')},
  maths:{cat:'stem',i:Sigma,n:'Maths',d:'Shows LaTeX as equations. When off, you see $x^2$',kb:340,off:true,load:()=>import('./maths.js')},
  code:{cat:'dev',i:Code,n:'Code highlighting',d:'Colours and language detection in code blocks',kb:4,eager:true,load:()=>import('./code.js')},
  images:{cat:'media',i:Image,n:'Images',d:'Paste or drop pictures into notes',kb:2,load:()=>import('./images.js')},
  docx:{cat:'io',i:FileText,n:'Word export',d:'Save notes as .docx',kb:4,load:()=>import('./docx.js')},
  ai:{cat:'ai',i:Sparkles,n:'Send to AI',d:'Claude, ChatGPT, Gemini and Perplexity',kb:2,eager:true,load:()=>import('./ai.js')}
};
