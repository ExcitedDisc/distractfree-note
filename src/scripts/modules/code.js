// Code highlighting: language grammars and language detection.
const KW={
  js:'break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await from as get set interface type enum implements private public protected readonly declare namespace abstract keyof',
  py:'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case',
  java:'abstract assert break case catch class continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static super switch synchronized this throw throws transient try var void volatile while record',
  c:'auto break case const continue default do else enum extern for goto if inline register return sizeof static struct switch typedef union volatile while class namespace template typename public private protected virtual override new delete this using try catch throw operator friend constexpr',
  cs:'abstract as base break case catch class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in interface internal is lock namespace new operator out override params private protected public readonly ref return sealed sizeof static struct switch this throw try typeof unchecked unsafe using virtual void volatile while async await var get set record',
  sql:'select from where and or not insert into values update set delete create table drop alter add primary key foreign references join inner left right outer full on group by order having limit offset as distinct union all exists in between like is case when then else end index view default unique check asc desc',
  sh:'if then else elif fi for while until do done case esac function in return local export readonly select'
};
const TY={js:'Array Object String Number Boolean Promise Map Set Date Math JSON console window document RegExp Error Symbol',py:'int float str bool list dict set tuple object print len range type open input enumerate zip map filter sorted sum min max abs isinstance super self',java:'int long short byte float double boolean char String Integer Double List ArrayList Map HashMap Object System',c:'int long short char float double bool void unsigned signed size_t std string vector map cout cin endl printf scanf',cs:'int long short byte float double decimal bool char string object List Dictionary Console Task',sh:'echo cd ls cat grep sed awk mkdir rm cp mv chmod sudo npm pip git python node curl source touch'};
const LIT={js:'true false null undefined NaN Infinity',py:'True False None',java:'true false null',c:'true false NULL nullptr',cs:'true false null',sql:'true false null',sh:'true false'};
const RX={cs:/\/\/[^\n]*/.source,cb:/\/\*[\s\S]*?\*\//.source,ch:/#[^\n]*/.source,cd:/--[^\n]*/.source,chtml:/<!--[\s\S]*?-->/.source,
  dq:/"(?:\\.|[^"\\\n])*"/.source,sq:/'(?:\\.|[^'\\\n])*'/.source,bt:/`(?:\\.|[^`\\])*`/.source,
  py:/[rRbBfFuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/.source,
  num:/\b(?:0[xX][\da-fA-F]+|0[bB][01]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[fFlLuUmMdD]?)\b/.source,
  fn:/\b[A-Za-z_$][\w$]*(?=\s*\()/.source,cap:/\b[A-Z][A-Za-z0-9_]*\b/.source,op:/[+\-*\/%=<>!&|^~?:]+/.source,dec:/@[\w.]+/.source,pp:/^[ \t]*#[ \t]*\w+/.source};
const kw=s=>'\\b(?:'+s.split(' ').join('|')+')\\b';
const cLike=(k,extra=[])=>[['com',RX.cs],['com',RX.cb],...extra,['str',RX.dq],['str',RX.sq],['kw',kw(KW[k])],['lit',kw(LIT[k])],['ty',kw(TY[k])],['num',RX.num],['fn',RX.fn],['ty',RX.cap],['op',RX.op]];
const LANGS={
  js:{parts:[['com',RX.cs],['com',RX.cb],['str',RX.dq],['str',RX.sq],['str',RX.bt],['kw',kw(KW.js)],['lit',kw(LIT.js)],['ty',kw(TY.js)],['num',RX.num],['fn',RX.fn],['ty',RX.cap],['op',RX.op]]},
  py:{parts:[['str',RX.py],['com',RX.ch],['ty',RX.dec],['kw',kw(KW.py)],['lit',kw(LIT.py)],['ty',kw(TY.py)],['num',RX.num],['fn',RX.fn],['ty',RX.cap],['op',RX.op]]},
  java:{parts:cLike('java',[['ty',RX.dec]])},
  c:{parts:cLike('c',[['kw',RX.pp]])},
  cs:{parts:cLike('cs',[['kw',RX.pp]])},
  html:{parts:[['com',RX.chtml],['tag',/<\/?[\w:-]+|\/?>/.source],['attr',/[\w:@.-]+(?=\s*=)/.source],['str',RX.dq],['str',RX.sq],['lit',/&#?\w+;/.source]]},
  css:{parts:[['com',RX.cb],['str',RX.dq],['str',RX.sq],['kw',/@[\w-]+|!important/.source],['num',/#[\da-fA-F]{3,8}\b|-?(?:\b\d+\.?\d*|\.\d+)(?:px|em|rem|%|vh|vw|vmin|vmax|s|ms|deg|fr|ch|pt)?\b/.source],['fn',RX.fn],['prop',/[\w-]+(?=\s*:[^:{;]*[;}\n])/.source],['tag',/[.#][\w-]+/.source],['op',/[{}:;,>+~]/.source]]},
  json:{parts:[['prop',/"(?:\\.|[^"\\\n])*"(?=\s*:)/.source],['str',RX.dq],['lit',kw('true false null')],['num',/-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/.source]]},
  sql:{flags:'i',parts:[['com',RX.cd],['com',RX.cb],['str',RX.sq],['str',RX.dq],['kw',kw(KW.sql)],['lit',kw(LIT.sql)],['ty',kw('int integer varchar char text date datetime timestamp boolean float real decimal numeric serial bigint')],['num',RX.num],['fn',RX.fn],['op',RX.op]]},
  sh:{parts:[['com',/(?:^|[ \t])#[^\n]*/.source],['str',RX.dq],['str',RX.sq],['prop',/\$\{?[\w@#?*!-]+\}?/.source],['kw',kw(KW.sh)],['ty',kw(TY.sh)],['lit',kw(LIT.sh)],['num',RX.num],['op',/[|&;<>]+/.source]]},
  diff:{parts:[['fn',/^@@.*$/.source],['com',/^(?:---|\+\+\+|diff |index ).*$/.source],['str',/^\+.*$/.source],['tag',/^-.*$/.source]]},
  mermaid:{parts:[['com',/%%.*$/.source],['str',RX.dq],['kw',/^\s*(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|mindmap|timeline|gitGraph|journey|section|title|subgraph|end|participant|actor|loop|alt|else|note)\b/.source],['op',/[-=.<>|:]{2,}/.source]]},
  plot:{parts:[['com',/#.*$/.source],['kw',/^\s*(?:x|y|title|xlabel|ylabel|points?|fit|slider)(?=\s*:)/.source],['num',RX.num],['fn',RX.fn],['op',RX.op]]},
  mindmap:{parts:[]},
  plain:{parts:[]}
};
const RE={};
export const kindOf=(k,g)=>LANGS[k].parts[g][0];
export const reOf=k=>RE[k]??=(LANGS[k].parts.length?new RegExp(LANGS[k].parts.map(p=>'('+p[1]+')').join('|'),'gm'+(LANGS[k].flags||'')):null);
export const detect=t=>{
  if(!t.trim())return 'plain';
  if(/^\s*</.test(t)&&/<\/?[a-zA-Z][\w-]*[\s>\/]/.test(t))return 'html';
  if(/^\s*[\[{]/.test(t)){try{JSON.parse(t);return 'json'}catch{}}
  if(/#include\s*[<"]|\bstd::|\bcout\s*<<|\bprintf\s*\(|\bint\s+main\s*\(/.test(t))return 'c';
  if(/\busing\s+System\b|\bConsole\.Write|\bnamespace\s+[\w.]+\s*[{;]/.test(t))return 'cs';
  if(/\bpublic\s+(static\s+)?(class|void)\b|\bSystem\.out\.print/.test(t))return 'java';
  if(/^\s*(def|class)\s+\w+.*:\s*$/m.test(t)||/\belif\b|\bprint\(|^\s*(import|from)\s+[\w.]+(\s+import\b.*)?\s*$/m.test(t)&&!/[{};]\s*$/m.test(t))return 'py';
  if(/\b(SELECT|INSERT\s+INTO|CREATE\s+TABLE|UPDATE|DELETE\s+FROM)\b[\s\S]*\b(FROM|VALUES|SET|WHERE|\()/i.test(t))return 'sql';
  if(/\b(function|const|let|var)\s|=>|console\.|document\.|\bimport\s.+\sfrom\s/.test(t))return 'js';
  if(/^#!|^\s*(\$ |sudo |npm |pip |cd |echo |git |ls\b|mkdir |export \w+=)/m.test(t))return 'sh';
  if(/[.#]?[\w-]+[^{}]*\{[^}]*:[^}]*\}/.test(t))return 'css';
  return 'plain';
};
