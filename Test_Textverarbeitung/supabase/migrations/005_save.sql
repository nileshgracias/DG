begin;
create function public.save_exam_document(p_session uuid,p_revision bigint,p_document jsonb,p_layout jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; p public.participants%rowtype; sub public.submissions%rowtype;
begin
 select * into s from public.exam_sessions where id=p_session for update;
 if not found then raise exception 'Forbidden'; end if;
 select * into p from public.participants where session_id=s.id and user_id=auth.uid() for update;
 if not found then raise exception 'Forbidden'; end if;
 select * into sub from public.submissions where participant_id=p.id for update;
 if not found then raise exception 'Submission unavailable'; end if;
 if sub.submitted_at is not null or s.status<>'running' or s.deadline is null or clock_timestamp()>=s.deadline+make_interval(secs=>p.extra_seconds) then raise exception 'Editing closed'; end if;
 if p_revision is distinct from sub.revision then raise exception 'Revision conflict'; end if;
 if p_document is null or jsonb_typeof(p_document)<>'object' or p_layout is null or jsonb_typeof(p_layout)<>'object' or octet_length(p_document::text)>25000000 or octet_length(p_layout::text)>100000 then raise exception 'Invalid document'; end if;
 update public.submissions set document=p_document,layout=p_layout,revision=revision+1,saved_at=clock_timestamp() where participant_id=p.id returning * into sub;
 return jsonb_build_object('revision',sub.revision,'saved_at',sub.saved_at);
end $$;
create function public.submit_exam_document(p_session uuid,p_revision bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; p public.participants%rowtype; sub public.submissions%rowtype;
begin
 select * into s from public.exam_sessions where id=p_session for update;
 if not found then raise exception 'Forbidden'; end if;
 select * into p from public.participants where session_id=s.id and user_id=auth.uid() for update;
 if not found then raise exception 'Forbidden'; end if;
 select * into sub from public.submissions where participant_id=p.id for update;
 if not found then raise exception 'Submission unavailable'; end if;
 if sub.submitted_at is not null then return jsonb_build_object('revision',sub.revision,'submitted_at',sub.submitted_at); end if;
 if s.status='waiting' then raise exception 'Exam not started'; end if;
 if p_revision is distinct from sub.revision then raise exception 'Revision conflict'; end if;
 update public.submissions set submitted_at=clock_timestamp() where participant_id=p.id returning * into sub;
 insert into public.audit_log(session_id,actor_id,action,details) values(s.id,auth.uid(),'submitted',jsonb_build_object('participant_id',p.id,'revision',sub.revision));
 return jsonb_build_object('revision',sub.revision,'submitted_at',sub.submitted_at);
end $$;
revoke all on function public.save_exam_document(uuid,bigint,jsonb,jsonb),public.submit_exam_document(uuid,bigint) from public,anon;
grant execute on function public.save_exam_document(uuid,bigint,jsonb,jsonb),public.submit_exam_document(uuid,bigint) to authenticated;
commit;
