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
import './style.css';
const FontSize=Extension.create({name:'fontSize',addGlobalAttributes(){return [{types:['textStyle'],attributes:{fontSize:{default:null,parseHTML:element=>element.style.fontSize||null,renderHTML:attrs=>attrs.fontSize?{style:'font-size: '+attrs.fontSize}:{}}}}]}});
const fonts=['Calibri','Arial','Times New Roman','Verdana','Georgia','Tahoma','Courier New','Cambria'];

const tabs=['Datei','Start','Einfügen','Entwurf','Layout','Referenzen','Sendungen','Überprüfen','Ansicht','Entwicklertools','Hilfe'];
function App(){
 const editor=useEditor({extensions:[StarterKit,TextStyle,FontFamily,Color,Highlight.configure({multicolor:true}),Underline,Subscript,Superscript,FontSize],content:'<p>Die digitale Welt</p><p>Computer begleiten uns in vielen Bereichen unseres Alltags.</p><p>Mit Textverarbeitung können wir Dokumente übersichtlich gestalten.</p>'});
 const [zoom,setZoom]=useState(100);
 const [fontSize,setFontSize]=useState('11');
 const [font,setFont]=useState('Calibri');
 const [ink,setInk]=useState('#000000');
 const [marker,setMarker]=useState('#ffff00');
 React.useEffect(()=>{if(!editor)return;const sync=()=>{const a=editor.getAttributes('textStyle');setFont(a.fontFamily||'Calibri');setFontSize(String(parseFloat(a.fontSize)||11));};editor.on('transaction',sync);return()=>{editor.off('transaction',sync)}},[editor]);
 const size=(n:number)=>{if(Number.isFinite(n)&&n>=1&&n<=200){setFontSize(String(n));editor?.chain().focus().setMark('textStyle',{fontSize:n+'pt'}).run()}};
 const changeCase=()=>{if(!editor)return;const {from,to,empty}=editor.state.selection;if(empty)return;const tr=editor.state.tr;const edits:{from:number,to:number,text:string,marks:import('@tiptap/pm/model').Mark[]}[]=[];editor.state.doc.nodesBetween(from,to,(node,pos)=>{if(node.isText&&node.text){const a=Math.max(from,pos),b=Math.min(to,pos+node.nodeSize);const t=node.text.slice(a-pos,b-pos);edits.push({from:a,to:b,text:t===t.toLocaleUpperCase('de')?t.toLocaleLowerCase('de'):t.toLocaleUpperCase('de'),marks:[...node.marks]})}});for(const e of edits.reverse())if(e.text)tr.replaceWith(e.from,e.to,editor.schema.text(e.text,e.marks));editor.view.dispatch(tr);editor.commands.focus()};

 const tool=(label:string,action?:()=>void,title?:string)=><button type="button" title={title||label} disabled={!action||!editor} onMouseDown={e=>e.preventDefault()} onClick={action}>{label}</button>;
 return <main><header><div className="top"><span>DG – Textverarbeitung · Entwicklungsprototyp</span><strong aria-label="Timer-Vorschau">20:00 <small>Vorschau</small></strong></div><nav>{tabs.map(t=><button key={t} disabled={t!=='Start'} className={t==='Start'?'active':''}>{t}</button>)}</nav>
 <div className="ribbon">
 <section><div className="tools">{tool('▣ Einfügen')}{tool('✂ Ausschneiden')}{tool('▤ Kopieren')}{tool('Format übertragen')}</div><footer>Zwischenablage</footer></section>
 <section><div className="tools"><select aria-label="Schriftart" value={font} onChange={e=>{setFont(e.target.value);editor?.chain().focus().setFontFamily(e.target.value).run()}}>{fonts.map(f=><option key={f}>{f}</option>)}</select><input aria-label="Schriftgröße in Punkt" type="number" min="1" max="200" list="font-sizes" style={{width:58}} value={fontSize} onChange={e=>setFontSize(e.target.value)} onBlur={()=>{if(fontSize!==String(parseFloat(editor?.getAttributes('textStyle').fontSize)||11))size(Number(fontSize))}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();size(Number(fontSize))}}}/><datalist id="font-sizes">{[8,9,10,11,12,14,16,18,20,22,24,28,36,48,72].map(n=><option key={n} value={n}/>)}</datalist>{tool('A↑',()=>size(Number(fontSize)+1),'Schrift vergrößern')}{tool('A↓',()=>size(Number(fontSize)-1),'Schrift verkleinern')}{tool('Aa',changeCase,'Groß-/Kleinschreibung umschalten')}{tool('A⌫',()=>editor?.chain().focus().unsetAllMarks().run(),'Zeichenformatierung löschen')}</div><div className="tools">{tool('F',()=>editor?.chain().focus().toggleBold().run(),'Fett')}{tool('K',()=>editor?.chain().focus().toggleItalic().run(),'Kursiv')}{tool('U',()=>editor?.chain().focus().toggleUnderline().run(),'Unterstreichen')}{tool('abc',()=>editor?.chain().focus().toggleStrike().run(),'Durchgestrichen')}{tool('x₂',()=>editor?.chain().focus().unsetSuperscript().toggleSubscript().run(),'Tiefgestellt')}{tool('x²',()=>editor?.chain().focus().unsetSubscript().toggleSuperscript().run(),'Hochgestellt')}{tool('▰',()=>editor?.chain().focus().toggleHighlight({color:marker}).run(),'Texthervorhebung') }<input aria-label="Textmarkerfarbe" type="color" value={marker} onChange={e=>{setMarker(e.target.value);editor?.chain().focus().setHighlight({color:e.target.value}).run()}}/>{tool('A',()=>editor?.chain().focus().setColor(ink).run(),'Schriftfarbe')}<input aria-label="Schriftfarbe auswählen" type="color" value={ink} onChange={e=>{setInk(e.target.value);editor?.chain().focus().setColor(e.target.value).run()}}/></div><footer>Schriftart</footer></section>
 <section><div className="tools">{tool('• Liste',()=>editor?.chain().focus().toggleBulletList().run())}{tool('1. Liste',()=>editor?.chain().focus().toggleOrderedList().run())}{tool('⇤')}{tool('⇥')}{tool('¶')}</div><div className="tools">{tool('≡',undefined,'Linksbündig')}{tool('≣',undefined,'Zentriert')}{tool('☰',undefined,'Rechtsbündig')}{tool('▤',undefined,'Blocksatz')}{tool('↕')}{tool('▦')}</div><footer>Absatz</footer></section>
 <section className="styles"><div className="tools">{['Standard','Überschrift 1','Überschrift 2','Titel','Untertitel','Zitat'].map((s,i)=><button key={s} disabled={i>2||!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(i===0)editor?.chain().focus().setParagraph().run();if(i===1||i===2)editor?.chain().focus().toggleHeading({level:i}).run()}}><b>AaBbCc</b><small>{s}</small></button>)}</div><footer>Formatvorlagen</footer></section>
 <section><div className="tools vertical">{tool('Suchen')}{tool('Ersetzen')}{tool('Markieren')}</div><footer>Bearbeiten</footer></section></div>
 <div className="ruler" aria-label="Lineal, nur Anzeige">{Array.from({length:17},(_,i)=><span key={i}>{i}</span>)}</div></header>
 <div className="workspace"><div className="pages" style={{zoom:zoom/100}}><article className="page"><div className="page-label">Aufgabenblatt · schreibgeschützt</div><h1>Test – Textverarbeitung</h1><p>Beispielaufgaben für die Entwicklung:</p><ol><li>Formatiere die Überschrift fett.</li><li>Gestalte den ersten Absatz kursiv.</li></ol></article><article className="page"><div className="page-label">Arbeitsblatt · bearbeitbar</div><EditorContent editor={editor}/></article></div></div>
 <div className="status"><span>2 Dokumentseiten (Vorschau)</span><div>{tool('↶',()=>editor?.chain().focus().undo().run(),'Rückgängig')}{tool('↷',()=>editor?.chain().focus().redo().run(),'Wiederholen')}</div><label>Zoom <input type="range" min="50" max="150" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/> {zoom}%</label></div></main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
