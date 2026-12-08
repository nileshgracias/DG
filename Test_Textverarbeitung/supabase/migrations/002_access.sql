begin;
-- Teacher membership is provisioned by an administrator, never by clients.
grant select on public.teachers, public.exams, public.exam_sessions, public.participants, public.submissions, public.audit_log to authenticated;
create policy teacher_self on public.teachers for select to authenticated using (id = (select auth.uid()));
create policy exam_owner on public.exams for select to authenticated using (teacher_id = (select auth.uid()));
create policy session_owner on public.exam_sessions for select to authenticated using (
 exists(select 1 from public.exams e where e.id = exam_id and e.teacher_id = (select auth.uid()))
);
create policy participant_self on public.participants for select to authenticated using (user_id = (select auth.uid()));
create policy participant_teacher on public.participants for select to authenticated using (
 exists(select 1 from public.exam_sessions s join public.exams e on e.id=s.exam_id where s.id=session_id and e.teacher_id=(select auth.uid()))
);
create policy submission_self on public.submissions for select to authenticated using (
 exists(select 1 from public.participants p where p.id=participant_id and p.user_id=(select auth.uid()))
);
create policy submission_teacher on public.submissions for select to authenticated using (
 exists(select 1 from public.participants p join public.exam_sessions s on s.id=p.session_id join public.exams e on e.id=s.exam_id where p.id=participant_id and e.teacher_id=(select auth.uid()))
);
create policy audit_teacher on public.audit_log for select to authenticated using (
 exists(select 1 from public.exam_sessions s join public.exams e on e.id=s.exam_id where s.id=session_id and e.teacher_id=(select auth.uid()))
);
-- No direct writes granted. Registration, exam content delivery, timing and
-- submission must use narrowly scoped server functions in later migrations.
commit;
