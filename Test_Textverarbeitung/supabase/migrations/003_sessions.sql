begin;
create function public.create_exam_session(p_exam uuid,p_class text) returns uuid
language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
 if not exists(select 1 from public.exams where id=p_exam and teacher_id=auth.uid()) then raise exception 'Forbidden'; end if;
 if p_class is null or length(trim(p_class)) not between 1 and 30 then raise exception 'Invalid class'; end if;
 insert into public.exam_sessions(exam_id,class_name) values(p_exam,trim(p_class)) returning id into sid;
 insert into public.audit_log(session_id,actor_id,action) values(sid,auth.uid(),'created');
 return sid;
end $$;
create function public.register_participant(p_session uuid,p_name text,p_class text,p_date date) returns uuid
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; pid uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select * into s from public.exam_sessions where id=p_session for update;
 if not found then raise exception 'Session unavailable'; end if;
 select id into pid from public.participants where session_id=p_session and user_id=auth.uid();
 if found then return pid; end if;
 if s.status<>'waiting' then raise exception 'Registration closed'; end if;
 if p_name is null or length(trim(p_name)) not between 1 and 120 or p_class is distinct from s.class_name or p_date is null then raise exception 'Invalid registration'; end if;
 insert into public.participants(session_id,user_id,student_name,class_name,exam_date) values(p_session,auth.uid(),trim(p_name),p_class,p_date) returning id into pid;
 insert into public.submissions(participant_id,document) select pid,initial_document from public.exams where id=s.exam_id;
 return pid;
end $$;
create function public.control_exam_session(p_session uuid,p_action text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; t timestamptz; duration integer;
begin
 select es.* into s from public.exam_sessions es join public.exams e on e.id=es.exam_id where es.id=p_session and e.teacher_id=auth.uid() for update of es;
 if not found then raise exception 'Forbidden'; end if;
 t:=clock_timestamp();
 if p_action='start' and s.status='waiting' then
 select duration_seconds into duration from public.exams where id=s.exam_id;
 update public.exam_sessions set status='running',started_at=t,deadline=t+make_interval(secs=>duration) where id=s.id;
 elsif p_action='pause' and s.status='running' and t<s.deadline then
 update public.exam_sessions set status='paused',paused_at=t where id=s.id;
 elsif p_action='resume' and s.status='paused' then
 update public.exam_sessions set status='running',deadline=deadline+(t-paused_at),paused_at=null where id=s.id;
 elsif p_action='close' and s.status in ('waiting','running','paused') then
 update public.exam_sessions set status='closed',paused_at=null where id=s.id;
 else raise exception 'Invalid transition'; end if;
 insert into public.audit_log(session_id,actor_id,action) values(s.id,auth.uid(),p_action);
 select * into s from public.exam_sessions where id=p_session;
 return to_jsonb(s);
end $$;
create function public.participant_exam_state(p_session uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; p public.participants%rowtype; e public.exams%rowtype; t timestamptz; remaining integer; submitted timestamptz;
begin
 select * into p from public.participants where session_id=p_session and user_id=auth.uid();
 if not found then raise exception 'Forbidden'; end if;
 select * into s from public.exam_sessions where id=p_session;
 select * into e from public.exams where id=s.exam_id;
 select submitted_at into submitted from public.submissions where participant_id=p.id;
 t:=clock_timestamp();
 remaining:=case when s.status in ('running','paused') then greatest(0,ceil(extract(epoch from (s.deadline+make_interval(secs=>p.extra_seconds)-case when s.status='paused' then s.paused_at else t end)))::integer) else 0 end;
 return jsonb_build_object('participant_id',p.id,'status',s.status,'server_time',t,'remaining_seconds',remaining,'editable',s.status='running' and remaining>0 and submitted is null,'submitted_at',submitted,'orange_seconds',e.orange_seconds,'red_seconds',e.red_seconds,'tasks',case when s.started_at is not null then e.tasks else null end);
end $$;
revoke all on function public.create_exam_session(uuid,text),public.register_participant(uuid,text,text,date),public.control_exam_session(uuid,text),public.participant_exam_state(uuid) from public,anon;
grant execute on function public.create_exam_session(uuid,text),public.register_participant(uuid,text,text,date),public.control_exam_session(uuid,text),public.participant_exam_state(uuid) to authenticated;
commit;
