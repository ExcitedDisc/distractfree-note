// Optional features. eager modules load at start; the rest load the first time they are used.
// off:true marks heavy modules, which stay off until the user turns them on.
import { Code, Sigma, GraduationCap, Sparkles, FileText, Image, Link, Columns3, LockKeyhole, HardDrive, AppWindow, Quote, SearchCheck, Waypoints, Layers, GitCompare, Keyboard, GalleryVerticalEnd, CalendarClock, FileStack, ChartSpline, Calculator, FlaskConical, Workflow, Play, Database, Braces, SquareTerminal } from 'lucide';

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
  cards:{cat:'study',i:GalleryVerticalEnd,n:'Flashcards',d:'Spaced repetition (FSRS) from “front :: back” lines and exam questions',kb:25,cmds:[['Flashcards','review and practise','home']],slash:[['Flashcard','front :: back','insert']],load:()=>import('./cards.js')},
  revise:{cat:'study',i:CalendarClock,n:'Revision planner',d:'Exam countdowns, timed papers, marking, confidence and timetables',kb:12,eager:true,cmds:[['Revision planner','exams, confidence, progress','home'],['Timed exam','','timed'],['Mark my answers','with a mark scheme','mark'],['Make a revision timetable','','plan']],load:()=>import('./revise.js')},
  anki:{cat:'study',i:FileStack,n:'Anki import and export',d:'Opens and saves .apkg flashcard decks',kb:750,off:true,cmds:[['Import an Anki deck','.apkg, .txt','importDeck'],['Export this note to Anki','.apkg','exportDeck']],load:()=>import('./anki.js')},
  maths:{cat:'stem',i:Sigma,n:'Maths',d:'LaTeX equations and chemical formulae. When off, you see $x^2$',kb:380,off:true,load:()=>import('./maths.js')},
  plots:{cat:'stem',i:ChartSpline,n:'Graphs',d:'Plots functions and data, with best-fit lines and sliders',kb:14,fence:['plot'],cmds:[['Insert a graph','','graph'],['Graph this table','points and best fit','fromTable']],slash:[['Graph','y = x²','graph']],load:()=>import('./plots.js')},
  chem:{cat:'stem',i:FlaskConical,n:'Chemistry',d:'Periodic table and equation balancer',kb:12,cmds:[['Periodic table','','table'],['Balance a chemical equation','','balancer']],load:()=>import('./chem.js')},
  calc:{cat:'stem',i:Calculator,n:'Calculator',d:'Scientific calculator with units, matrices and algebra',kb:680,off:true,cmds:[['Calculator','units, matrices, solve','openCalc']],load:()=>import('./calc.js')},
  code:{cat:'dev',i:Code,n:'Code highlighting',d:'Colours and language detection in code blocks',kb:4,eager:true,load:()=>import('./code.js')},
  runner:{cat:'dev',i:Play,n:'Run JavaScript and HTML',d:'Runs code blocks in a sandbox, plus a regular expression tester',kb:6,code:['Run','run',['js','html','css']],cmds:[['Regular expression tester','','regex']],load:()=>import('./runner.js')},
  python:{cat:'dev',i:SquareTerminal,n:'Run Python',d:'Python with its standard library, run in a sandbox',kb:13000,off:true,code:['Run','run',['py']],load:()=>import('./python.js')},
  sqlrun:{cat:'dev',i:Database,n:'Run SQL',d:'SQLite playground that can also query tables in the note',kb:750,off:true,code:['Run','run',['sql']],cmds:[['Empty this note’s SQL database','','reset']],load:()=>import('./sqlrun.js')},
  format:{cat:'dev',i:Braces,n:'Tidy code',d:'Formats JavaScript, CSS, HTML and JSON, and checks JSON',kb:1200,off:true,code:['Tidy','tidy',['js','json','css','html']],load:()=>import('./format.js')},
  diagrams:{cat:'dev',i:Workflow,n:'Diagrams',d:'Mermaid flowcharts, sequence diagrams, mind maps and Gantt charts',kb:1500,off:true,fence:['mermaid'],cmds:[['Insert a diagram','Mermaid','insert'],['Insert a Gantt chart','','gantt']],slash:[['Diagram','Mermaid','insert']],load:()=>import('./diagrams.js')},
  images:{cat:'media',i:Image,n:'Images',d:'Paste or drop pictures into notes',kb:2,load:()=>import('./images.js')},
  docx:{cat:'io',i:FileText,n:'Word export',d:'Save notes as .docx',kb:4,load:()=>import('./docx.js')},
  ai:{cat:'ai',i:Sparkles,n:'Send to AI',d:'Claude, ChatGPT, Gemini and Perplexity',kb:2,eager:true,load:()=>import('./ai.js')}
};
