begin;
create function public.recover_exam_document(p_session uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p public.participants%rowtype; sub public.submissions%rowtype;
begin
 select * into p from public.participants where session_id=p_session and user_id=auth.uid() for share;
 if not found then raise exception 'Forbidden'; end if;
 select * into sub from public.submissions where participant_id=p.id;
 if not found then raise exception 'Submission unavailable'; end if;
 return jsonb_build_object('state',public.participant_exam_state(p_session),'document',sub.document,'layout',sub.layout,'revision',sub.revision,'saved_at',sub.saved_at,'submitted_at',sub.submitted_at);
end $$;
-- The new identity must be verified by the teacher out of band.
-- Never expose an identity-transfer operation to an unverified student.
create function public.transfer_exam_identity(p_session uuid,p_participant uuid,p_new_user uuid) returns void
language plpgsql security definer set search_path='' as $$
declare s public.exam_sessions%rowtype; p public.participants%rowtype;
begin
 select es.* into s from public.exam_sessions es join public.exams e on e.id=es.exam_id where es.id=p_session and e.teacher_id=auth.uid() for update of es;
 if not found then raise exception 'Forbidden'; end if;
 if s.status='closed' then raise exception 'Session closed'; end if;
 select * into p from public.participants where id=p_participant and session_id=s.id for update;
 if not found then raise exception 'Participant unavailable'; end if;
 if exists(select 1 from public.submissions where participant_id=p.id and submitted_at is not null) then raise exception 'Already submitted'; end if;
 if p_new_user is null or not exists(select 1 from auth.users where id=p_new_user and is_anonymous=true) then raise exception 'Invalid replacement identity'; end if;
 if exists(select 1 from public.participants where user_id=p_new_user) then raise exception 'Identity already assigned'; end if;
 update public.participants set user_id=p_new_user where id=p.id;
 insert into public.audit_log(session_id,actor_id,action,details) values(s.id,auth.uid(),'identity_transfer',jsonb_build_object('participant_id',p.id));
end $$;
revoke all on function public.recover_exam_document(uuid),public.transfer_exam_identity(uuid,uuid,uuid) from public,anon;
grant execute on function public.recover_exam_document(uuid),public.transfer_exam_identity(uuid,uuid,uuid) to authenticated;
commit;
