create or replace function public.protect_linked_work_review() returns trigger language plpgsql security invoker set search_path=public as $$begin
  if auth.uid()=old.student_id and (new.review_status,new.reviewer_id) is distinct from (old.review_status,old.reviewer_id) then
    if not (old.review_status='none' and new.review_status='requested' and new.reviewer_id is null) then
      raise exception 'Use the review request workflow';
    end if;
  end if;
  return new;
end$$;