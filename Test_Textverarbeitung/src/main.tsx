import React from 'react';
import {createRoot} from 'react-dom/client';
import {useEditor, EditorContent} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import './style.css';
function App(){const editor=useEditor({extensions:[StarterKit],content:'<p>Beispieltext zur technischen Erprobung.</p>'});return <main><h1>DG – Textverarbeitung</h1><p>Entwicklungsprototyp – keine Prüfung</p><section><button disabled={!editor} onClick={()=>editor?.chain().focus().toggleBold().run()}>Fett</button><button disabled={!editor} onClick={()=>editor?.chain().focus().toggleItalic().run()}>Kursiv</button><button disabled={!editor} onClick={()=>editor?.chain().focus().undo().run()}>Rückgängig</button></section><article><EditorContent editor={editor}/></article></main>};
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
