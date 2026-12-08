import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useEditor, EditorContent} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import './style.css';
const tabs=['Datei','Start','Einfügen','Entwurf','Layout','Referenzen','Sendungen','Überprüfen','Ansicht','Entwicklertools','Hilfe'];
function App(){
 const editor=useEditor({extensions:[StarterKit],content:'<p>Die digitale Welt</p><p>Computer begleiten uns in vielen Bereichen unseres Alltags.</p><p>Mit Textverarbeitung können wir Dokumente übersichtlich gestalten.</p>'});
 const [zoom,setZoom]=useState(100);
 const tool=(label:string,action?:()=>void,title?:string)=><button type="button" title={title||label} disabled={!action||!editor} onMouseDown={e=>e.preventDefault()} onClick={action}>{label}</button>;
 return <main><header><div className="top"><span>DG – Textverarbeitung · Entwicklungsprototyp</span><strong aria-label="Timer-Vorschau">20:00 <small>Vorschau</small></strong></div><nav>{tabs.map(t=><button key={t} disabled={t!=='Start'} className={t==='Start'?'active':''}>{t}</button>)}</nav>
 <div className="ribbon">
 <section><div className="tools">{tool('▣ Einfügen')}{tool('✂ Ausschneiden')}{tool('▤ Kopieren')}{tool('Format übertragen')}</div><footer>Zwischenablage</footer></section>
 <section><div className="tools"><select aria-label="Schriftart" disabled><option>Calibri</option></select><select aria-label="Schriftgröße" disabled><option>11</option></select>{tool('A↑')}{tool('A↓')}{tool('Aa')}</div><div className="tools">{tool('F',()=>editor?.chain().focus().toggleBold().run(),'Fett')}{tool('K',()=>editor?.chain().focus().toggleItalic().run(),'Kursiv')}{tool('U',undefined,'Unterstreichen')}{tool('abc',()=>editor?.chain().focus().toggleStrike().run(),'Durchgestrichen')}{tool('x₂')}{tool('x²')}{tool('A▾')}{tool('▰')}{tool('A Farbe')}</div><footer>Schriftart</footer></section>
 <section><div className="tools">{tool('• Liste',()=>editor?.chain().focus().toggleBulletList().run())}{tool('1. Liste',()=>editor?.chain().focus().toggleOrderedList().run())}{tool('⇤')}{tool('⇥')}{tool('¶')}</div><div className="tools">{tool('≡',undefined,'Linksbündig')}{tool('≣',undefined,'Zentriert')}{tool('☰',undefined,'Rechtsbündig')}{tool('▤',undefined,'Blocksatz')}{tool('↕')}{tool('▦')}</div><footer>Absatz</footer></section>
 <section className="styles"><div className="tools">{['Standard','Überschrift 1','Überschrift 2','Titel','Untertitel','Zitat'].map((s,i)=><button key={s} disabled={i>2||!editor} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(i===0)editor?.chain().focus().setParagraph().run();if(i===1||i===2)editor?.chain().focus().toggleHeading({level:i}).run()}}><b>AaBbCc</b><small>{s}</small></button>)}</div><footer>Formatvorlagen</footer></section>
 <section><div className="tools vertical">{tool('Suchen')}{tool('Ersetzen')}{tool('Markieren')}</div><footer>Bearbeiten</footer></section></div>
 <div className="ruler" aria-label="Lineal, nur Anzeige">{Array.from({length:17},(_,i)=><span key={i}>{i}</span>)}</div></header>
 <div className="workspace"><div className="pages" style={{zoom:zoom/100}}><article className="page"><div className="page-label">Aufgabenblatt · schreibgeschützt</div><h1>Test – Textverarbeitung</h1><p>Beispielaufgaben für die Entwicklung:</p><ol><li>Formatiere die Überschrift fett.</li><li>Gestalte den ersten Absatz kursiv.</li></ol></article><article className="page"><div className="page-label">Arbeitsblatt · bearbeitbar</div><EditorContent editor={editor}/></article></div></div>
 <div className="status"><span>2 Dokumentseiten (Vorschau)</span><div>{tool('↶',()=>editor?.chain().focus().undo().run(),'Rückgängig')}{tool('↷',()=>editor?.chain().focus().redo().run(),'Wiederholen')}</div><label>Zoom <input type="range" min="50" max="150" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/> {zoom}%</label></div></main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
