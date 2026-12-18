begin;
create function public.save_site_quick(edits jsonb, office_edits jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare current_office public.offices%rowtype; entry record; changed integer; n integer;
begin
  if not public.is_manager() or not exists (select 1 from public.profiles where id=auth.uid() and active) then
    raise insufficient_privilege;
  end if;
  if jsonb_typeof(office_edits) is distinct from 'object' then raise exception 'invalid_content_batch'; end if;
  n := public.save_site_content(edits);
  if office_edits = '{}'::jsonb then return n; end if;
  select * into strict current_office from public.offices where id=1 for update;
  for entry in select * from jsonb_each(office_edits) loop
    if entry.key not in ('hero_l1','hero_l2','tagline','address','phone','about') or entry.value->>'value' is null or char_length(entry.value->>'value')>8000 then
      raise exception 'invalid_content_batch';
    end if;
    if (to_jsonb(current_office)->>entry.key) is distinct from (entry.value->>'expected') then raise exception 'content_conflict'; end if;
    n := n+1;
  end loop;
  update public.offices set
    hero_l1=coalesce(office_edits#>>'{hero_l1,value}',hero_l1),
    hero_l2=coalesce(office_edits#>>'{hero_l2,value}',hero_l2),
    tagline=coalesce(office_edits#>>'{tagline,value}',tagline),
    address=coalesce(office_edits#>>'{address,value}',address),
    phone=coalesce(office_edits#>>'{phone,value}',phone),
    about=coalesce(office_edits#>>'{about,value}',about),
    updated_at=now() where id=1;
  get diagnostics changed = row_count;
  if changed<>1 then raise exception 'content_conflict'; end if;
  return n;
end;
$$;
revoke all on function public.save_site_quick(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.save_site_quick(jsonb,jsonb) to authenticated;
commit;
