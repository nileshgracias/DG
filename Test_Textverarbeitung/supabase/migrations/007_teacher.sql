begin;
create function public.save_exam(p_id uuid,p_title text,p_tasks jsonb,p_document jsonb,p_duration integer,p_orange integer,p_red integer) returns uuid
language plpgsql security definer set search_path='' as $$
declare eid uuid;
begin
 if not exists(select 1 from public.teachers where id=auth.uid()) then raise exception 'Forbidden'; end if;
 if p_title is null or length(trim(p_title)) not between 1 and 200 or p_tasks is null or p_document is null then raise exception 'Invalid exam'; end if;
 if p_id is null then
 insert into public.exams(teacher_id,title,tasks,initial_document,duration_seconds,orange_seconds,red_seconds) values(auth.uid(),p_title,p_tasks,p_document,p_duration,p_orange,p_red) returning id into eid;
 else
 select id into eid from public.exams where id=p_id and teacher_id=auth.uid() for update;
 if not found then raise exception 'Forbidden'; end if;
 if exists(select 1 from public.exam_sessions where exam_id=eid) then raise exception 'Exam already used; create a copy'; end if;
 update public.exams set title=p_title,tasks=p_tasks,initial_document=p_document,duration_seconds=p_duration,orange_seconds=p_orange,red_seconds=p_red where id=eid;
 end if;
 return eid;
end $$;
revoke all on function public.save_exam(uuid,text,jsonb,jsonb,integer,integer,integer) from public,anon;
grant execute on function public.save_exam(uuid,text,jsonb,jsonb,integer,integer,integer) to authenticated;
commit;
