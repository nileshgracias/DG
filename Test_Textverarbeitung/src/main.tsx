import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useEditor, EditorContent} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextStyle from '@tiptap/extension-text-style';
import FontFamily from '@tiptap/extension-font-family';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import {Extension} from '@tiptap/core';
import {Plugin,PluginKey} from '@tiptap/pm/state';
import {Decoration,DecorationSet} from '@tiptap/pm/view';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import './style.css';
const cellAttrs={backgroundColor:{default:null,parseHTML:(el:HTMLElement)=>el.style.backgroundColor||null,renderHTML:(a:Record<string,string>)=>a.backgroundColor?{style:'background-color:'+a.backgroundColor}:{}},border:{default:null,parseHTML:(el:HTMLElement)=>el.style.border||null,renderHTML:(a:Record<string,string>)=>a.border?{style:'border:'+a.border}:{}}};
const DGCell=TableCell.extend({addAttributes(){return {...this.parent?.(),...cellAttrs}}});
const DGHeader=TableHeader.extend({addAttributes(){return {...this.parent?.(),...cellAttrs}}});
const searchKey=new PluginKey<{query:string,matchCase:boolean}>('dgSearch');
function findMatches(doc:import('@tiptap/pm/model').Node,query:string,matchCase:boolean){
 const result:{from:number,to:number}[]=[];if(!query)return result;
 const escaped=Array.from(query,c=>'.*+?^${}()|[]\\'.includes(c)?'\\'+c:c).join('');const re=new RegExp(escaped,matchCase?'gu':'giu');
 doc.descendants((node,pos)=>{if(!node.isTextblock)return;let text='',positions:number[]=[];node.forEach((child,offset)=>{if(child.isText){text+=child.text||'';for(let i=0;i<child.nodeSize;i++)positions.push(pos+1+offset+i)}else{text+='\u0000';positions.push(pos+1+offset)}});for(const m of text.matchAll(re)){const i=m.index!;result.push({from:positions[i],to:positions[i+m[0].length-1]+1})}return false});return result;
}
const SearchExtension=Extension.create({name:'dgSearch',addProseMirrorPlugins(){return [new Plugin({key:searchKey,state:{init:()=>({query:'',matchCase:false}),apply:(tr,old)=>tr.getMeta(searchKey)||old},props:{decorations(state){const q=searchKey.getState(state);return DecorationSet.create(state.doc,q?findMatches(state.doc,q.query,q.matchCase).map(m=>Decoration.inline(m.from,m.to,{class:'dg-search-hit'})):[])}}})]}});

const FontSize=Extension.create({name:'fontSize',addGlobalAttributes(){return [{types:['textStyle'],attributes:{fontSize:{default:null,parseHTML:element=>element.style.fontSize||null,renderHTML:attrs=>attrs.fontSize?{style:'font-size: '+attrs.fontSize}:{}}}}]}});
const ParagraphFormat=Extension.create({name:'paragraphFormat',addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:Object.fromEntries([['textAlign','text-align'],['lineHeight','line-height'],['marginTop','margin-top'],['marginBottom','margin-bottom'],['marginLeft','margin-left'],['backgroundColor','background-color'],['border','border']].map(([key,css])=>[key,{default:null,parseHTML:(element:HTMLElement)=>element.style.getPropertyValue(css)||null,renderHTML:(attrs:Record<string,string>)=>attrs[key]?{style:css+': '+attrs[key]}:{}}]))}]}});
const styleNames=['Standard','Kein Leerraum','Überschrift 1','Überschrift 2','Überschrift 3','Titel','Untertitel','Schwache Hervorhebung','Hervorhebung','Intensive Hervorhebung','Fett','Zitat'];
const StylePreset=Extension.create({name:'stylePreset',addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{preset:{default:null,parseHTML:el=>el.getAttribute('data-preset'),renderHTML:attrs=>attrs.preset?{'data-preset':attrs.preset}:{}}}}]}});
const fonts=['Calibri','Arial','Times New Roman','Verdana','Georgia','Tahoma','Courier New','Cambria'];

const tabs=['Datei','Start','Einfügen','Entwurf','Layout','Referenzen','Sendungen','Überprüfen','Ansicht','Entwicklertools','Hilfe'];
function App(){
 const editor=useEditor({extensions:[StarterKit,TextStyle,FontFamily,Color,Highlight.configure({multicolor:true}),Underline,Subscript,Superscript,FontSize,ParagraphFormat,StylePreset,SearchExtension,Table.configure({resizable:true}),TableRow,DGCell,DGHeader],content:'<p>Die digitale Welt</p><p>Computer begleiten uns in vielen Bereichen unseres Alltags.</p><p>Mit Textverarbeitung können wir Dokumente übersichtlich gestalten.</p>'});
 const [zoom,setZoom]=useState(100);
 const [tab,setTab]=useState('Start');
 const [tableActive,setTableActive]=useState(false);
 const [tableGrid,setTableGrid]=useState({rows:0,cols:0});
 const [cellColor,setCellColor]=useState('#ffffcc');
 React.useEffect(()=>{if(!editor)return;const sync=()=>{const active=editor.isActive('table');setTableActive(active);if(!active)setTab(t=>t.startsWith('Tabellen')?'Start':t)};editor.on('transaction',sync);return()=>{editor.off('transaction',sync)}},[editor]);

 const [searchOpen,setSearchOpen]=useState(false);
 const [replaceOpen,setReplaceOpen]=useState(false);
 const [query,setQuery]=useState('');
 const [replacement,setReplacement]=useState('');
 const [matchCase,setMatchCase]=useState(false);
 const [matchCount,setMatchCount]=useState(0);
 const [currentMatch,setCurrentMatch]=useState(-1);
 React.useEffect(()=>{if(!editor)return;const q=searchOpen?query:'';editor.view.dispatch(editor.state.tr.setMeta(searchKey,{query:q,matchCase}));const sync=()=>{setMatchCount(findMatches(editor.state.doc,q,matchCase).length);setCurrentMatch(-1)};sync();editor.on('update',sync);return()=>{editor.off('update',sync)}},[editor,query,matchCase,searchOpen]);
 const navigateMatch=(direction:number)=>{if(!editor)return;const matches=findMatches(editor.state.doc,query,matchCase);if(!matches.length)return;const i=currentMatch<0?(direction>0?0:matches.length-1):(currentMatch+direction+matches.length)%matches.length;editor.chain().focus().setTextSelection(matches[i]).scrollIntoView().run();setCurrentMatch(i)};
 const replaceMatches=(all:boolean)=>{if(!editor||!query)return;const matches=findMatches(editor.state.doc,query,matchCase);if(!matches.length)return;const targets=all?matches:[matches[Math.max(0,Math.min(currentMatch,matches.length-1))]];const tr=editor.state.tr;for(const m of [...targets].reverse())tr.insertText(replacement,m.from,m.to);editor.view.dispatch(tr);editor.commands.focus();setCurrentMatch(-1)};

 const applyStyle=(i:number)=>{if(!editor)return;
 if(i>=7&&i<=10){const c=editor.chain().focus();if(i===10)c.setBold();else{c.setItalic();if(i===7)c.setColor('#777777');if(i===9)c.setColor('#185abd').setBold()}c.run();return}
 const c=editor.chain().focus();if(i>=2&&i<=4)c.setHeading({level:(i-1) as 1|2|3});else c.setParagraph();c.run();
 const {from,to}=editor.state.selection;const tr=editor.state.tr;
 editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.type.name==='paragraph'||node.type.name==='heading'){tr.setNodeMarkup(pos,undefined,{...node.attrs,preset:String(i),textAlign:null,lineHeight:null,marginTop:null,marginBottom:null,marginLeft:null,backgroundColor:null,border:null});tr.removeMark(pos+1,pos+node.nodeSize-1)}});
 if(tr.docChanged)editor.view.dispatch(tr);editor.commands.focus();
 };

 const [paint,setPaint]=useState(false);
 const [clipboardMessage,setClipboardMessage]=useState('');
 const copiedMarks=React.useRef<readonly import('@tiptap/pm/model').Mark[]|null>(null);
 const clipboard=async(kind:'copy'|'cut'|'paste')=>{
 if(!editor)return;const {from,to,empty}=editor.state.selection;
 try{
 if(kind==='paste'){
 if(!navigator.clipboard?.read)throw Error('clipboard unavailable');
 const items=await navigator.clipboard.read();
 if(editor.state.selection.from!==from||editor.state.selection.to!==to)throw Error('selection changed');
 for(const item of items){if(item.types.includes('text/html')){editor.chain().focus().insertContent(await (await item.getType('text/html')).text()).run();setClipboardMessage('Eingefügt');return}
 if(item.types.includes('text/plain')){const value=await (await item.getType('text/plain')).text();editor.chain().focus().command(({tr})=>{tr.insertText(value);return true}).run();setClipboardMessage('Eingefügt');return}}
 }else{
 if(empty){setClipboardMessage('Bitte zuerst Text markieren.');return}
 const doc=editor.state.doc;const slice=doc.slice(from,to);
 const serializer=editor.view.serializeForClipboard(slice);
 if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('clipboard unavailable');
 await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([serializer.dom.innerHTML],{type:'text/html'}),'text/plain':new Blob([serializer.text],{type:'text/plain'})})]);
 if(kind==='cut'&&editor.state.doc===doc&&editor.state.selection.from===from&&editor.state.selection.to===to)editor.chain().focus().deleteSelection().run();
 setClipboardMessage(kind==='cut'?'Ausschneiden: Zwischenablage aktualisiert':'Kopiert');
 }
 }catch{setClipboardMessage('Browserzugriff nicht verfügbar. Bitte Strg + '+(kind==='copy'?'C':kind==='cut'?'X':'V')+' verwenden.');editor.commands.focus()}
 };
 const startPaint=()=>{if(!editor)return;if(paint){copiedMarks.current=null;setPaint(false);return}const sel=editor.state.selection;copiedMarks.current=sel.empty?(editor.state.storedMarks||sel.$from.marks()):(editor.state.doc.nodeAt(sel.from)?.marks||sel.$from.marks());setPaint(true);setClipboardMessage('Zieltext markieren; Esc zum Abbrechen.');editor.commands.focus()};
 React.useEffect(()=>{if(!editor||!paint)return;const apply=()=>{const {from,to,empty}=editor.state.selection;if(empty||!copiedMarks.current)return;const tr=editor.state.tr.removeMark(from,to);for(const mark of copiedMarks.current)tr.addMark(from,to,mark);copiedMarks.current=null;setPaint(false);editor.view.dispatch(tr);setClipboardMessage('Zeichenformatierung übertragen')};const cancel=(e:KeyboardEvent)=>{if(e.key==='Escape'){copiedMarks.current=null;setPaint(false);setClipboardMessage('Format übertragen abgebrochen')}};const dom=editor.view.dom;dom.addEventListener('pointerup',apply);dom.addEventListener('keyup',apply);dom.addEventListener('keydown',cancel);return()=>{dom.removeEventListener('pointerup',apply);dom.removeEventListener('keyup',apply);dom.removeEventListener('keydown',cancel)}},[editor,paint]);

 const [paragraphShade,setParagraphShade]=useState('#ffffcc');
 const [showMarks,setShowMarks]=useState(false);
 const paragraphAttr=(key:string,value:string|null)=>{if(!editor)return;const {from,to}=editor.state.selection;const tr=editor.state.tr;editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.type.name==='paragraph'||node.type.name==='heading')tr.setNodeMarkup(pos,undefined,{...node.attrs,[key]:value})});if(tr.docChanged)editor.view.dispatch(tr);editor.commands.focus()};
 const indent=(delta:number)=>{if(!editor)return;if(editor.isActive('listItem')){if(delta>0)editor.chain().focus().sinkListItem('listItem').run();else editor.chain().focus().liftListItem('listItem').run();return}const {from,to}=editor.state.selection;const tr=editor.state.tr;editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.type.name==='paragraph'||node.type.name==='heading'){const n=Math.max(0,Math.min(240,(parseFloat(node.attrs.marginLeft)||0)+delta));tr.setNodeMarkup(pos,undefined,{...node.attrs,marginLeft:n+'pt'})}});if(tr.docChanged)editor.view.dispatch(tr);editor.commands.focus()};

 const [fontSize,setFontSize]=useState('11');
 const [font,setFont]=useState('Calibri');
 const [ink,setInk]=useState('#000000');
 const [marker,setMarker]=useState('#ffff00');
 React.useEffect(()=>{if(!editor)return;const sync=()=>{const a=editor.getAttributes('textStyle');setFont(a.fontFamily||'Calibri');setFontSize(String(parseFloat(a.fontSize)||11));};editor.on('transaction',sync);return()=>{editor.off('transaction',sync)}},[editor]);
 const size=(n:number)=>{if(Number.isFinite(n)&&n>=1&&n<=200){setFontSize(String(n));editor?.chain().focus().setMark('textStyle',{fontSize:n+'pt'}).run()}};
 const changeCase=()=>{if(!editor)return;const {from,to,empty}=editor.state.selection;if(empty)return;const tr=editor.state.tr;const edits:{from:number,to:number,text:string,marks:import('@tiptap/pm/model').Mark[]}[]=[];editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.isText&&node.text){const a=Math.max(from,pos),b=Math.min(to,pos+node.nodeSize);const t=node.text.slice(a-pos,b-pos);edits.push({from:a,to:b,text:t===t.toLocaleUpperCase('de')?t.toLocaleLowerCase('de'):t.toLocaleUpperCase('de'),marks:[...node.marks]})}});for(const e of edits.reverse())if(e.text)tr.replaceWith(e.from,e.to,editor.schema.text(e.text,e.marks));editor.view.dispatch(tr);editor.commands.focus()};

 const tool=(label:string,action?:()=>void,title?:string)=><button type="button" title={title||label} disabled={!action||!editor} onMouseDown={e=>e.preventDefault()} onClick={action}>{label}</button>;
 return <main><header><div className="top"><span>DG – Textverarbeitung · Entwicklungsprototyp</span><strong aria-label="Timer-Vorschau">20:00 <small>Vorschau</small></strong></div><nav>{[...tabs,...(tableActive?['Tabellenentwurf','Tabellenlayout']:[])].map(t=><button key={t} disabled={!['Start','Einfügen','Tabellenentwurf','Tabellenlayout'].includes(t)} className={t===tab?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</nav>
 {tab==="Start"&&<div className="ribbon">
 <section><div className="tools">{tool('▣ Einfügen',()=>void clipboard('paste'))}{tool('✂ Ausschneiden',()=>void clipboard('cut'))}{tool('▤ Kopieren',()=>void clipboard('copy'))}{tool(paint?'🖌 Abbrechen':'🖌 Format übertragen',startPaint)}</div><footer>Zwischenablage</footer></section>
 <section><div className="tools"><select aria-label="Schriftart" value={font} onChange={e=>{setFont(e.target.value);editor?.chain().focus().setFontFamily(e.target.value).run()}}>{fonts.map(f=><option key={f}>{f}</option>)}</select><input aria-label="Schriftgröße in Punkt" type="number" min="1" max="200" list="font-sizes" style={{width:58}} value={fontSize} onChange={e=>setFontSize(e.target.value)} onBlur={()=>{if(fontSize!==String(parseFloat(editor?.getAttributes('textStyle').fontSize)||11))size(Number(fontSize))}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();size(Number(fontSize))}}}/><datalist id="font-sizes">{[8,9,10,11,12,14,16,18,20,22,24,28,36,48,72].map(n=><option key={n} value={n}/>)}</datalist>{tool('A↑',()=>size(Number(fontSize)+1),'Schrift vergrößern')}{tool('A↓',()=>size(Number(fontSize)-1),'Schrift verkleinern')}{tool('Aa',changeCase,'Groß-/Kleinschreibung umschalten')}{tool('A⌫',()=>editor?.chain().focus().unsetAllMarks().run(),'Zeichenformatierung löschen')}</div><div className="tools">{tool('F',()=>editor?.chain().focus().toggleBold().run(),'Fett')}{tool('K',()=>editor?.chain().focus().toggleItalic().run(),'Kursiv')}{tool('U',()=>editor?.chain().focus().toggleUnderline().run(),'Unterstreichen')}{tool('abc',()=>editor?.chain().focus().toggleStrike().run(),'Durchgestrichen')}{tool('x₂',()=>editor?.chain().focus().unsetSuperscript().toggleSubscript().run(),'Tiefgestellt')}{tool('x²',()=>editor?.chain().focus().unsetSubscript().toggleSuperscript().run(),'Hochgestellt')}{tool('▰',()=>editor?.chain().focus().toggleHighlight({color:marker}).run(),'Texthervorhebung') }<input aria-label="Textmarkerfarbe" type="color" value={marker} onChange={e=>{setMarker(e.target.value);editor?.chain().focus().setHighlight({color:e.target.value}).run()}}/>{tool('A',()=>editor?.chain().focus().setColor(ink).run(),'Schriftfarbe')}<input aria-label="Schriftfarbe auswählen" type="color" value={ink} onChange={e=>{setInk(e.target.value);editor?.chain().focus().setColor(e.target.value).run()}}/></div><footer>Schriftart</footer></section>
 <section><div className="tools">{tool('• Liste',()=>editor?.chain().focus().toggleBulletList().run(),'Aufzählungszeichen')}{tool('1. Liste',()=>editor?.chain().focus().toggleOrderedList().run(),'Nummerierung')}{tool('⇤',()=>indent(-18),'Einzug verkleinern')}{tool('⇥',()=>indent(18),'Einzug vergrößern')}{tool('A↓Z',undefined,'Sortieren – noch nicht verfügbar')}{tool('¶',()=>setShowMarks(v=>!v),'Absatzmarken anzeigen')}</div><div className="tools">{[['≡','left','Linksbündig'],['≣','center','Zentriert'],['☰','right','Rechtsbündig'],['▤','justify','Blocksatz']].map(([label,value,title])=><React.Fragment key={value}>{tool(label,()=>paragraphAttr('textAlign',value),title)}</React.Fragment>)}<select aria-label="Zeilenabstand" value="" onChange={e=>paragraphAttr('lineHeight',e.target.value)}><option value="" disabled>↕ Zeilen</option>{['1','1.15','1.5','2','2.5','3'].map(n=><option key={n} value={n}>{n.replace('.',',')}</option>)}</select><input type="color" aria-label="Absatzschattierung" value={paragraphShade} onChange={e=>{setParagraphShade(e.target.value);paragraphAttr('backgroundColor',e.target.value)}}/>{tool('▦',()=>paragraphAttr('border','1px solid #000'),'Absatzrahmen')}{tool('□',()=>paragraphAttr('border',null),'Rahmen entfernen')}</div><div className="tools">{[['marginTop','Vor'],['marginBottom','Nach']].map(([key,label])=><label key={key}>{label} <select aria-label={'Absatzabstand '+label} value="" onChange={e=>paragraphAttr(key,e.target.value+'pt')}><option value="" disabled>pt</option>{[0,3,6,8,12,18,24].map(n=><option key={n} value={n}>{n}</option>)}</select></label>)}</div><footer>Absatz</footer></section>
 <section className="styles"><div className="tools style-gallery">{styleNames.map((name,i)=><button key={name} disabled={!editor} title={name} onMouseDown={e=>e.preventDefault()} onClick={()=>applyStyle(i)}><b className={'sample-'+i}>AaBbCc</b><small>{name}</small></button>)}</div><footer>Formatvorlagen</footer></section>
 <section><div className="tools vertical">{tool('Suchen',()=>{setSearchOpen(true);setReplaceOpen(false)})}{tool('Ersetzen',()=>{setSearchOpen(true);setReplaceOpen(true)})}{tool('Markieren',()=>editor?.chain().focus().selectAll().run(),'Gesamtes Arbeitsblatt markieren')}</div><footer>Bearbeiten</footer></section></div>}
 {tab==='Einfügen'&&<div className="ribbon"><section><strong>Tabelle einfügen</strong><div className="table-grid" onMouseLeave={()=>setTableGrid({rows:0,cols:0})}>{Array.from({length:80},(_,i)=>{const rows=Math.floor(i/10)+1,cols=i%10+1;return <button key={i} aria-label={cols+' Spalten, '+rows+' Zeilen'} className={rows<=tableGrid.rows&&cols<=tableGrid.cols?'chosen':''} onMouseEnter={()=>setTableGrid({rows,cols})} onFocus={()=>setTableGrid({rows,cols})} onMouseDown={e=>e.preventDefault()} onClick={()=>{editor?.chain().focus().insertTable({rows,cols,withHeaderRow:false}).run();setTab('Tabellenlayout')}}/>})}</div><footer>{tableGrid.cols} × {tableGrid.rows}</footer></section></div>}
 {tab==='Tabellenlayout'&&tableActive&&<div className="ribbon"><section><div className="tools">{tool('Zeile oben',()=>editor?.chain().focus().addRowBefore().run())}{tool('Zeile unten',()=>editor?.chain().focus().addRowAfter().run())}{tool('Spalte links',()=>editor?.chain().focus().addColumnBefore().run())}{tool('Spalte rechts',()=>editor?.chain().focus().addColumnAfter().run())}</div><div className="tools">{tool('Zeile löschen',()=>editor?.chain().focus().deleteRow().run())}{tool('Spalte löschen',()=>editor?.chain().focus().deleteColumn().run())}{tool('Tabelle löschen',()=>editor?.chain().focus().deleteTable().run())}</div><footer>Zeilen und Spalten</footer></section><section><div className="tools">{tool('Zellen verbinden',()=>editor?.chain().focus().mergeCells().run())}{tool('Zelle teilen',()=>editor?.chain().focus().splitCell().run())}</div><footer>Verbinden</footer></section></div>}
 {tab==='Tabellenentwurf'&&tableActive&&<div className="ribbon"><section><div className="tools">{tool('Kopfzeile',()=>editor?.chain().focus().toggleHeaderRow().run())}{tool('Kopfspalte',()=>editor?.chain().focus().toggleHeaderColumn().run())}<input type="color" aria-label="Zellenfarbe" value={cellColor} onChange={e=>{setCellColor(e.target.value);editor?.chain().focus().setCellAttribute('backgroundColor',e.target.value).run()}}/>{tool('Keine Füllung',()=>editor?.chain().focus().setCellAttribute('backgroundColor',null).run())}{tool('Rahmen',()=>editor?.chain().focus().setCellAttribute('border','1px solid black').run())}{tool('Kein Rahmen',()=>editor?.chain().focus().setCellAttribute('border','0 solid transparent').run())}</div><footer>Tabellenformatierung</footer></section></div>}
 <div className="ruler" aria-label="Lineal, nur Anzeige">{Array.from({length:17},(_,i)=><span key={i}>{i}</span>)}</div></header>
 {searchOpen&&<aside className="search-panel"><label>Suchen <input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")navigateMatch(e.shiftKey?-1:1)}} autoFocus/></label><label><input type="checkbox" checked={matchCase} onChange={e=>setMatchCase(e.target.checked)}/> Groß-/Kleinschreibung</label><span aria-live="polite">{currentMatch>=0?currentMatch+1+" / ":""}{matchCount} Treffer</span><button disabled={!matchCount} onClick={()=>navigateMatch(-1)}>↑</button><button disabled={!matchCount} onClick={()=>navigateMatch(1)}>↓</button>{replaceOpen&&<><label>Ersetzen durch <input value={replacement} onChange={e=>setReplacement(e.target.value)}/></label><button disabled={!matchCount} onClick={()=>replaceMatches(false)}>Ersetzen</button><button disabled={!matchCount} onClick={()=>replaceMatches(true)}>Alle ersetzen</button></>}<button onClick={()=>setSearchOpen(false)}>Schließen ×</button></aside>}<div className="workspace"><div className="pages" style={{zoom:zoom/100}}><article className="page"><div className="page-label">Aufgabenblatt · schreibgeschützt</div><h1>Test – Textverarbeitung</h1><p>Beispielaufgaben für die Entwicklung:</p><ol><li>Formatiere die Überschrift fett.</li><li>Gestalte den ersten Absatz kursiv.</li></ol></article><article className="page"><div className="page-label">Arbeitsblatt · bearbeitbar</div><EditorContent editor={editor} className={showMarks?"show-marks":""}/></article></div></div>
 <div className="status"><span aria-live="polite">{clipboardMessage||"2 Dokumentseiten (Vorschau)"}</span><div>{tool('↶',()=>editor?.chain().focus().undo().run(),'Rückgängig')}{tool('↷',()=>editor?.chain().focus().redo().run(),'Wiederholen')}</div><label>Zoom <input type="range" min="50" max="150" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/> {zoom}%</label></div></main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
