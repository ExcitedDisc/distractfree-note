// Optional features. eager modules load at start; the rest load the first time they are used.
// off:true marks heavy modules, which stay off until the user turns them on.
import { Code, Sigma, GraduationCap, Sparkles, FileText, Image, Link, Columns3, LockKeyhole, HardDrive, AppWindow, Quote, SearchCheck, Waypoints, Layers, GitCompare, Keyboard, GalleryVerticalEnd, CalendarClock, FileStack, ChartSpline, Calculator, FlaskConical, Workflow, Play, Database, Braces, SquareTerminal, PenTool, FileSearch, ScanText, Mic, Network, Timer, ListTodo, PenLine, StickyNote, FileInput, Presentation, FileUp, FolderSync, KeyRound, Cpu } from 'lucide';

export const CATS={store:'Storage and privacy',write:'Writing and notes',plan:'Planning',study:'Study',stem:'Maths and science',dev:'Programming',media:'Media',io:'Import and export',ai:'AI'};
export const MODS={
  backup:{cat:'store',i:HardDrive,n:'Storage and backups',d:'Automatic backups to a folder, encrypted backups and space used',kb:3,eager:true,load:()=>import('./backup.js')},
  vault:{cat:'store',i:LockKeyhole,n:'Encrypted notes',d:'Lock chosen notes with a password. Locks itself when you’re away',kb:3,cmds:[['Encrypt or decrypt this note','password','toggle']],load:()=>import('./vault.js')},
  links:{cat:'write',i:Link,n:'Links and tags',d:'[[Note links]], what links here, unlinked mentions, embedded notes and #tags',kb:7,eager:true,cmds:[['Show part of another note here','embed','embed'],['Suggest tags for this note','','suggestTags']],slash:[['Embed a note','![[note]]','embed']],load:()=>import('./links.js')},
  tabs:{cat:'write',i:AppWindow,n:'Tabs and split view',d:'Keep several notes open, or read one beside another',kb:3,eager:true,cmds:[['Open a note in a new tab','','newTab'],['Next tab','','next'],['Close this tab','','close'],['Open a note beside this one','split view','beside']],load:()=>import('./tabs.js')},
  search:{cat:'write',i:SearchCheck,n:'Smart search',d:'Finds notes despite typos, and spots duplicate notes',kb:20,cmds:[['Find duplicate notes','','duplicates']],load:()=>import('./search.js')},
  cite:{cat:'write',i:Quote,n:'Footnotes and citations',d:'Numbered footnotes, with Harvard, APA and MLA references',kb:3,cmds:[['Insert footnote','','footnote'],['Insert citation','Harvard, APA, MLA','citation']],slash:[['Footnote','','footnote'],['Citation','Harvard, APA, MLA','citation']],load:()=>import('./cite.js')},
  spaces:{cat:'write',i:Layers,n:'Workspaces and bulk editing',d:'Separate sets of notes, and changes to many notes at once',kb:7,eager:true,cmds:[['Workspaces','switch or create','manage'],['Edit several notes at once','move, tag, trash','bulk']],load:()=>import('./spaces.js')},
  compare:{cat:'write',i:GitCompare,n:'Compare versions',d:'Shows what changed between versions, notes or code blocks',kb:12,cmds:[['Compare notes or code','side by side','openCompare']],load:()=>import('./compare.js')},
  keys:{cat:'write',i:Keyboard,n:'Custom shortcuts',d:'Choose your own keys for any command',kb:3,cmds:[['Change keyboard shortcuts','','openKeys']],load:()=>import('./keys.js')},
  graph:{cat:'write',i:Waypoints,n:'Knowledge graph',d:'A map of how your notes link together',kb:430,off:true,cmds:[['Knowledge graph','','openGraph']],load:()=>import('./graph.js')},
  board:{cat:'write',i:Columns3,n:'Board view',d:'Shows a table as cards you can drag between columns',kb:2,load:()=>import('./board.js')},
  exam:{cat:'study',i:GraduationCap,n:'Exam practice',d:'Word-count badges, self-test and question templates',kb:1,eager:true,load:()=>import('./exam.js')},
  writing:{cat:'write',i:PenLine,n:'Writing goals and checks',d:'Daily goals, readability, common words and offline style checks',kb:7,eager:true,cmds:[['Check my writing','readability, style','review'],['Writing progress','daily goal','progress']],load:()=>import('./writing.js')},
  scratch:{cat:'write',i:StickyNote,n:'Scratchpad',d:'Catch a thought without leaving your note',kb:2,cmds:[['Scratchpad','quick capture','openPad']],load:()=>import('./scratch.js')},
  tasks:{cat:'plan',i:ListTodo,n:'Tasks and calendar',d:'Checklist items from every note, with dates and repeats',kb:8,cmds:[['Tasks','from every note','openTasks'],['Calendar','','calendar']],load:()=>import('./tasks.js')},
  pomodoro:{cat:'plan',i:Timer,n:'Focus timer',d:'Pomodoro sessions with breaks',kb:4,cmds:[['Focus timer','pomodoro','openTimer'],['Start or pause focus timer','','toggle']],load:()=>import('./pomodoro.js')},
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
  mind:{cat:'media',i:Network,n:'Mind maps',d:'Draws an indented list as a mind map you can edit',kb:5,fence:['mindmap'],cmds:[['Insert a mind map','','insert']],slash:[['Mind map','','insert']],load:()=>import('./mind.js')},
  audio:{cat:'media',i:Mic,n:'Voice recordings',d:'Record audio into a note. Asks for your microphone',kb:4,off:true,cmds:[['Record audio','start or stop','record'],['Recordings','','library']],slash:[['Recording','microphone','record']],load:()=>import('./audio.js')},
  draw:{cat:'media',i:PenTool,n:'Drawing',d:'Whiteboard, circuit symbols and drawing on pictures',kb:14,off:true,cmds:[['New drawing','whiteboard, circuits','start']],slash:[['Drawing','whiteboard','start']],load:()=>import('./draw.js')},
  pdf:{cat:'media',i:FileSearch,n:'PDF reader',d:'Read, highlight and quote PDFs beside your notes',kb:2600,off:true,vendor:'pdfjs',cmds:[['PDFs','open, highlight','library']],slash:[['PDF','link or quote','library']],load:()=>import('./pdf.js')},
  ocr:{cat:'media',i:ScanText,n:'Text from pictures',d:'Reads English text in images, on your device',kb:7000,off:true,vendor:'ocr',cmds:[['Read text in the last picture','OCR','pick']],load:()=>import('./ocr.js')},
  importer:{cat:'io',i:FileInput,n:'Import from other apps',d:'Obsidian vaults, Notion exports, Excel sheets, ChatGPT and Claude chats',kb:9,cmds:[['Import from another app','Obsidian, Notion, Excel, ChatGPT','home'],['Insert a table from a file','.xlsx, .csv','table']],load:()=>import('./importer.js')},
  wordin:{cat:'io',i:FileUp,n:'Word import',d:'Opens .docx files as notes, with pictures and tables',kb:400,off:true,cmds:[['Import a Word document','.docx','pick']],load:()=>import('./wordin.js')},
  present:{cat:'io',i:Presentation,n:'Present and share',d:'Slideshows, several notes in one PDF, and links that contain a note',kb:7,cmds:[['Slideshow','present this note','slides'],['Combined PDF of several notes','','pdf'],['Copy a share link','the note is in the link','link']],load:()=>import('./present.js')},
  sync:{cat:'io',i:FolderSync,n:'Folder and WebDAV sync',d:'Keeps notes as .md files in a folder, or on your own WebDAV server such as Nextcloud',kb:11,off:true,eager:true,cmds:[['Sync settings','folder, WebDAV','home'],['Sync now','','now']],load:()=>import('./sync.js')},
  docx:{cat:'io',i:FileText,n:'Word export',d:'Save notes as .docx',kb:4,load:()=>import('./docx.js')},
  ai:{cat:'ai',i:Sparkles,n:'Send to AI',d:'Claude, ChatGPT, Gemini and Perplexity, with your own prompts and a check for personal details',kb:6,eager:true,load:()=>import('./ai.js')},
  aikey:{cat:'ai',i:KeyRound,n:'Ask AI with your own service',d:'Answers inside the editor, from any OpenAI- or Anthropic-compatible address, including local servers',kb:9,off:true,cmds:[['Ask AI about this note','your own service','open'],['AI service settings','address, key, model','settings']],load:()=>import('./aikey.js')},
  localai:{cat:'ai',i:Cpu,n:'On-device AI',d:'Summaries and search by meaning that run in this browser. Downloads models from huggingface.co (23 to 285 MB)',kb:14500,off:true,vendor:'ort',cmds:[['Summarise on this device','','summary'],['Search by meaning','on this device','meaning'],['Delete downloaded AI models','','forget']],load:()=>import('./localai.js')}
};

// Starting points. Each lists the optional modules it turns on; anything in KEEP is never changed by a preset.
export const KEEP=['backup','vault','sync','images','importer','wordin','docx','present','links','spaces'];
export const PRESETS={
  minimal:{n:'Minimal',d:'Just the page and your notes',on:[]},
  student:{n:'Student',d:'Maths, exams, flashcards, revision',on:['search','exam','cards','revise','tasks','pomodoro','maths','plots','chem','cite','compare','writing','mind','code','ai']},
  developer:{n:'Developer',d:'Code, running it, diagrams',on:['search','code','runner','sqlrun','format','diagrams','compare','keys','tabs','board','tasks']},
  writer:{n:'Writer',d:'Goals, style checks, a scratchpad',on:['search','writing','scratch','compare','pomodoro','cite','tabs']},
  researcher:{n:'Researcher',d:'Citations, PDFs, linked notes',on:['search','cite','pdf','graph','tabs','compare','writing','tasks','ai']},
};
