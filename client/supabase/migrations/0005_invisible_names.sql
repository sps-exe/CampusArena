-- More characters that take no room. Only one function changes. Run after 0004.

create or replace function public.clean_text(value text, longest integer, label text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  value := regexp_replace(coalesce(value, ''), '[\u00AD\u115F\u1160\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\u034F\u17B4\u17B5\u180B-\u180F\u2800\u3164\uFEFF\uFFA0]', '', 'g');
  value := trim(regexp_replace(value, '[ \t\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]+', ' ', 'g'));
  if value ~ '^[\s\u200C\u200D\uFE00-\uFE0F\U000E0000-\U000E007F]*$' then value := ''; end if; -- joiners alone are invisible too, inside words and emoji they stay
  if char_length(value) > longest then raise exception '% can have at most % characters', label, longest; end if;
  return value;
end $$;
