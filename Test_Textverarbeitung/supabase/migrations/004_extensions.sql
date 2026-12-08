begin;
alter table public.exam_sessions add column class_extra_seconds integer not null default 0 check(class_extra_seconds between 0 and 10800);
create function public.extend_exam_time(p_session uuid,p_participant uuid,p_seconds integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; p public.participants%rowtype;
begin
 if p_seconds is null or p_seconds not between 1 and 10800 then raise exception 'Invalid extension'; end if;
 select es.* into s from public.exam_sessions es join public.exams e on e.id=es.exam_id where es.id=p_session and e.teacher_id=auth.uid() for update of es;
 if not found then raise exception 'Forbidden'; end if;
 if s.status not in ('waiting','running','paused') then raise exception 'Session closed'; end if;
 if p_participant is null then
 update public.exam_sessions set class_extra_seconds=class_extra_seconds+p_seconds,deadline=case when deadline is null then null else deadline+make_interval(secs=>p_seconds) end where id=s.id;
 else
 select * into p from public.participants where id=p_participant and session_id=s.id for update;
 if not found then raise exception 'Participant unavailable'; end if;
 if exists(select 1 from public.submissions where participant_id=p.id and submitted_at is not null) then raise exception 'Already submitted'; end if;
 update public.participants set extra_seconds=extra_seconds+p_seconds where id=p.id;
 end if;
 insert into public.audit_log(session_id,actor_id,action,details) values(s.id,auth.uid(),'extend_time',jsonb_build_object('participant_id',p_participant,'seconds',p_seconds));
 return jsonb_build_object('session_id',s.id,'participant_id',p_participant,'added_seconds',p_seconds);
end $$;
create or replace function public.control_exam_session(p_session uuid,p_action text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; t timestamptz; duration integer;
begin
 select es.* into s from public.exam_sessions es join public.exams e on e.id=es.exam_id where es.id=p_session and e.teacher_id=auth.uid() for update of es;
 if not found then raise exception 'Forbidden'; end if;
 t:=clock_timestamp();
 if p_action='start' and s.status='waiting' then
 select duration_seconds into duration from public.exams where id=s.exam_id;
 update public.exam_sessions set status='running',started_at=t,deadline=t+make_interval(secs=>duration+s.class_extra_seconds) where id=s.id;
 elsif p_action='pause' and s.status='running' and (t<s.deadline or exists(select 1 from public.participants p join public.submissions sub on sub.participant_id=p.id where p.session_id=s.id and sub.submitted_at is null and t<s.deadline+make_interval(secs=>p.extra_seconds))) then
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
revoke all on function public.extend_exam_time(uuid,uuid,integer) from public,anon;
grant execute on function public.extend_exam_time(uuid,uuid,integer) to authenticated;
commit;
