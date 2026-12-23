// Maths: KaTeX and its styles, loaded the first time a note has an equation.
import katex from 'katex';
import 'katex/contrib/mhchem';
import cssUrl from 'katex/dist/katex.min.css?url';

const link=document.createElement('link');
link.rel='stylesheet';link.href=cssUrl;document.head.append(link);

export const mathml=tex=>katex.renderToString(tex,{output:'mathml',throwOnError:false});
export const render=(el,tex)=>katex.render(tex,el,{throwOnError:false});
