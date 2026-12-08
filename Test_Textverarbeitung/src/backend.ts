import {createClient} from '@supabase/supabase-js';
const env=(import.meta as ImportMeta & {env:Record<string,string|undefined>}).env;
const url=env.VITE_SUPABASE_URL || 'https://oxhkufpkvqlgygzpgbah.supabase.co';
const key=env.VITE_SUPABASE_ANON_KEY || "sb_publishable_l-vCDGi8flT7GoIeA5oqrw_fKc8ESHJ";
export const backend=url&&key?createClient(url,key):null;
export const sessionId=new URLSearchParams(location.search).get('session');
export type ExamState={participant_id:string;status:'waiting'|'running'|'paused'|'closed';server_time:string;remaining_seconds:number;editable:boolean;submitted_at:string|null;orange_seconds:number;red_seconds:number;tasks:unknown};
export type Recovery={state:ExamState;document:Record<string,unknown>;layout:Record<string,unknown>;revision:number;saved_at:string;submitted_at:string|null};
async function rpc<T>(name:string,args:Record<string,unknown>):Promise<T>{
 if(!backend)throw new Error('Backend nicht eingerichtet');
 const {data,error}=await backend.rpc(name,args);
 if(error)throw new Error(error.message);
 return data as T;
}
export async function studentIdentity(){
 if(!backend)throw new Error('Backend nicht eingerichtet');
 const {data,error}=await backend.auth.getSession();
 if(error)throw error;
 if(data.session){if(!data.session.user.is_anonymous)throw new Error('In diesem Browser bist du bereits als Lehrkraft angemeldet. Bitte öffne den Prüfungslink in einem privaten Browserfenster oder verwende einen anderen Browser.');return data.session.user.id;}
 const result=await backend.auth.signInAnonymously();
 if(result.error)throw result.error;
 if(!result.data.user)throw new Error('Anmeldung fehlgeschlagen');
 return result.data.user.id;
}
export const register=(session:string,name:string,className:string,date:string)=>rpc<string>('register_participant',{p_session:session,p_name:name,p_class:className,p_date:date});
export const state=(session:string)=>rpc<ExamState>('participant_exam_state',{p_session:session});
export const recover=(session:string)=>rpc<Recovery>('recover_exam_document',{p_session:session});
export const save=(session:string,revision:number,document:unknown,layout:unknown)=>rpc<{revision:number;saved_at:string}>('save_exam_document',{p_session:session,p_revision:revision,p_document:document,p_layout:layout});
export const submit=(session:string,revision:number)=>rpc<{revision:number;submitted_at:string}>('submit_exam_document',{p_session:session,p_revision:revision});
