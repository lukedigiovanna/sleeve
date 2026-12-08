-- Rename in place so IDs, metadata, ownership, and existing foreign keys survive.
alter table public.albums rename to works;
alter table public.album_artists rename to work_artists;
alter table public.album_genres rename to work_genres;
alter table public.album_instruments rename to work_instruments;
alter table public.album_links rename to work_links;
alter table public.work_artists rename column album_id to work_id;
alter table public.work_artists rename constraint album_artists_album_id_user_id_fkey to work_artists_work_id_user_id_fkey;
alter table public.work_artists rename constraint album_artists_artist_id_user_id_fkey to work_artists_artist_id_user_id_fkey;
alter table public.work_genres rename column album_id to work_id;
alter table public.work_genres rename constraint album_genres_album_id_user_id_fkey to work_genres_work_id_user_id_fkey;
alter table public.work_genres rename constraint album_genres_genre_id_user_id_fkey to work_genres_genre_id_user_id_fkey;
alter table public.work_instruments rename column album_id to work_id;
alter table public.work_instruments rename constraint album_instruments_album_id_user_id_fkey to work_instruments_work_id_user_id_fkey;
alter table public.work_instruments rename constraint album_instruments_instrument_id_user_id_fkey to work_instruments_instrument_id_user_id_fkey;
alter table public.work_links rename column album_id to work_id;
alter table public.work_links rename constraint album_links_album_id_user_id_fkey to work_links_work_id_user_id_fkey;
alter table public.listening_entries rename column album_id to work_id;
alter table public.listening_entries rename constraint listening_entries_album_id_user_id_fkey to listening_entries_work_id_user_id_fkey;

alter table public.works
    add column musical_key text,
    add column catalog_number text;

create table public.work_versions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid(),
    work_id uuid not null,
    label text not null check (length(btrim(label)) > 0),
    conductor text,
    ensemble text,
    performers text[],
    city text,
    venue text,
    performance_date date,
    performance_year smallint check (performance_year between 1 and 9999),
    is_live boolean,
    release_year smallint check (release_year between 1000 and 9999),
    notes text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    check (performance_year = extract(year from performance_date)),
    unique (work_id, user_id, id),
    foreign key (work_id, user_id) references public.works(id, user_id) on delete cascade
);

create trigger set_work_versions_updated_at
    before update on public.work_versions
    for each row execute function public.set_updated_at();

alter table public.work_versions enable row level security;
create policy "Users manage their own work versions"
    on public.work_versions for all to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);
revoke all on public.work_versions from anon;
grant select, insert, update, delete on public.work_versions to authenticated;

alter table public.listening_entries
    add column work_version_id uuid,
    add column attended_in_person boolean,
    add constraint listening_entries_work_version_fkey
        foreign key (work_id, user_id, work_version_id)
        references public.work_versions (work_id, user_id, id)
        on delete set null (work_version_id);

create index listening_entries_work_version_id_idx
    on public.listening_entries (work_version_id)
    where work_version_id is not null;

-- These function bodies refer to table names explicitly.
create or replace function public.validate_image_reference()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    image_url text;
    old_url text;
    asset_id uuid;
begin
    image_url := to_jsonb(new)->>tg_argv[0];
    if tg_op = 'UPDATE' then
        old_url := to_jsonb(old)->>tg_argv[0];
        if image_url is not distinct from old_url then return new; end if;
    end if;
    if image_url is null then return new; end if;
    -- BEFORE INSERT also runs on the INSERT side of an upsert. Preserve an
    -- existing legacy URL there; the UPDATE trigger validates any actual change.
    if tg_op = 'INSERT' then
        case tg_table_name
            when 'works' then select artwork_url into old_url from public.works where id = new.id and user_id = new.user_id;
            when 'artists' then select photo_url into old_url from public.artists where id = new.id and user_id = new.user_id;
            when 'instruments' then select i.image_url into old_url from public.instruments i where i.id = new.id and i.user_id = new.user_id;
        end case;
        if image_url is not distinct from old_url then return new; end if;
    end if;

    select id into asset_id from public.image_assets
    where public_url = image_url and user_id = new.user_id and deleting_at is null and ready_at is not null
    for share;
    if asset_id is null then
        raise exception 'Import the image before saving it, or clear the image field.';
    end if;
    return new;
end;
$$;
revoke all on function public.validate_image_reference() from public, anon, authenticated;
create or replace function public.claim_unused_image_assets()
returns table(id uuid, storage_path text)
language plpgsql security definer set search_path = '' as $$
declare
    asset public.image_assets;
    claimed integer := 0;
begin
    for asset in select a.* from public.image_assets a
        where a.deleting_at is not null or (
            a.last_used_at < now() - interval '7 days'
            and not exists (select 1 from public.works where artwork_url = a.public_url)
            and not exists (select 1 from public.artists where photo_url = a.public_url)
            and not exists (select 1 from public.instruments where image_url = a.public_url)
        )
        order by a.created_at limit 500 for update skip locked
    loop
        -- A fresh statement after acquiring the lock sees any just-committed save.
        if not exists (select 1 from public.works where artwork_url = asset.public_url)
            and not exists (select 1 from public.artists where photo_url = asset.public_url)
            and not exists (select 1 from public.instruments where image_url = asset.public_url) then
            update public.image_assets a set deleting_at = coalesce(a.deleting_at, now()) where a.id = asset.id;
            id := asset.id;
            storage_path := asset.storage_path;
            return next;
            claimed := claimed + 1;
            if claimed >= 100 then return; end if;
        end if;
    end loop;
end;
$$;
revoke all on function public.claim_unused_image_assets() from public, anon, authenticated;
grant execute on function public.claim_unused_image_assets() to service_role;


create or replace function public.save_library_changes(changes jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
    result jsonb := '{}'::jsonb;
    removed_link_artist_ids uuid[];
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;
    if changes ?| array['albums', 'album_artists', 'album_genres', 'album_instruments', 'album_links'] then
        raise exception 'Refresh the app before saving your library.';
    end if;

    -- Every save takes the same per-user graph lock, before any changes.
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 517));
    delete from public.genre_parents t
    using jsonb_populate_recordset(null::public.genre_parents, coalesce(changes->'genre_parents'->'deleted', '[]'::jsonb)) r
    where t.parent_genre_id = r.parent_genre_id and t.child_genre_id = r.child_genre_id;
    with removed as (
        delete from public.artist_links t
        using jsonb_populate_recordset(null::public.artist_links, coalesce(changes->'artist_links'->'deleted', '[]'::jsonb)) r
        where t.id = r.id
        returning t.artist_id
    ) select coalesce(array_agg(artist_id), '{}'::uuid[]) into removed_link_artist_ids from removed;
    delete from public.listening_entries t
    using jsonb_populate_recordset(null::public.listening_entries, coalesce(changes->'listening_entries'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    delete from public.work_links t
    using jsonb_populate_recordset(null::public.work_links, coalesce(changes->'work_links'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    delete from public.work_instruments t
    using jsonb_populate_recordset(null::public.work_instruments, coalesce(changes->'work_instruments'->'deleted', '[]'::jsonb)) r
    where t.work_id = r.work_id and t.instrument_id = r.instrument_id;
    delete from public.work_genres t
    using jsonb_populate_recordset(null::public.work_genres, coalesce(changes->'work_genres'->'deleted', '[]'::jsonb)) r
    where t.work_id = r.work_id and t.genre_id = r.genre_id;
    delete from public.work_artists t
    using jsonb_populate_recordset(null::public.work_artists, coalesce(changes->'work_artists'->'deleted', '[]'::jsonb)) r
    where t.work_id = r.work_id and t.artist_id = r.artist_id;
    delete from public.instrument_categories t
    using jsonb_populate_recordset(null::public.instrument_categories, coalesce(changes->'instrument_categories'->'deleted', '[]'::jsonb)) r
    where t.instrument_id = r.instrument_id and t.category = r.category;
    delete from public.works t
    using jsonb_populate_recordset(null::public.works, coalesce(changes->'works'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    delete from public.instruments t
    using jsonb_populate_recordset(null::public.instruments, coalesce(changes->'instruments'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    delete from public.genres t
    using jsonb_populate_recordset(null::public.genres, coalesce(changes->'genres'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    delete from public.artists t
    using jsonb_populate_recordset(null::public.artists, coalesce(changes->'artists'->'deleted', '[]'::jsonb)) r
    where t.id = r.id;
    with saved as (
        insert into public.artists (id, name, sort_name, country, musicbrainz_id, photo_url, user_id)
        select r.id, r.name, r.sort_name, r.country, r.musicbrainz_id, r.photo_url, auth.uid()
        from jsonb_populate_recordset(null::public.artists, coalesce(changes->'artists'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set name = excluded.name, sort_name = excluded.sort_name, country = excluded.country, musicbrainz_id = excluded.musicbrainz_id, photo_url = excluded.photo_url
        returning *
    ) select result || jsonb_build_object('artists', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.genres (id, name, user_id)
        select r.id, r.name, auth.uid()
        from jsonb_populate_recordset(null::public.genres, coalesce(changes->'genres'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set name = excluded.name
        returning *
    ) select result || jsonb_build_object('genres', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.genre_parents (parent_genre_id, child_genre_id, user_id)
        select r.parent_genre_id, r.child_genre_id, auth.uid()
        from jsonb_populate_recordset(null::public.genre_parents, coalesce(changes->'genre_parents'->'saved', '[]'::jsonb)) r
        on conflict do nothing returning *
    ) select result || jsonb_build_object('genre_parents', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.instruments (id, name, image_url, user_id)
        select r.id, r.name, r.image_url, auth.uid()
        from jsonb_populate_recordset(null::public.instruments, coalesce(changes->'instruments'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set name = excluded.name, image_url = excluded.image_url
        returning *
    ) select result || jsonb_build_object('instruments', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.works (id, title, sort_title, release_year, artwork_url, musicbrainz_release_group_id, record_label, vinyl_status, musical_key, catalog_number, user_id)
        select r.id, r.title, r.sort_title, r.release_year, r.artwork_url, r.musicbrainz_release_group_id, r.record_label, r.vinyl_status, r.musical_key, r.catalog_number, auth.uid()
        from jsonb_populate_recordset(null::public.works, coalesce(changes->'works'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set title = excluded.title, sort_title = excluded.sort_title, release_year = excluded.release_year, artwork_url = excluded.artwork_url, musicbrainz_release_group_id = excluded.musicbrainz_release_group_id, record_label = excluded.record_label,
            musical_key = excluded.musical_key, catalog_number = excluded.catalog_number,
            -- Older clients omit this field; explicit null clears the status.
            vinyl_status = case when exists (
                select 1
                from jsonb_array_elements(changes->'works'->'saved') item
                where (item->>'id')::uuid = excluded.id and item ? 'vinyl_status'
            ) then excluded.vinyl_status else works.vinyl_status end
        returning *
    ) select result || jsonb_build_object('works', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.instrument_categories (instrument_id, category, user_id)
        select r.instrument_id, r.category, auth.uid()
        from jsonb_populate_recordset(null::public.instrument_categories, coalesce(changes->'instrument_categories'->'saved', '[]'::jsonb)) r
        on conflict (instrument_id, category) do nothing
        returning *
    ) select result || jsonb_build_object('instrument_categories', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.work_artists (work_id, artist_id, role, position, user_id)
        select r.work_id, r.artist_id, r.role, r.position, auth.uid()
        from jsonb_populate_recordset(null::public.work_artists, coalesce(changes->'work_artists'->'saved', '[]'::jsonb)) r
        on conflict (work_id, artist_id) do update set role = excluded.role, position = excluded.position
        returning *
    ) select result || jsonb_build_object('work_artists', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.work_genres (work_id, genre_id, is_primary, user_id)
        select r.work_id, r.genre_id, r.is_primary, auth.uid()
        from jsonb_populate_recordset(null::public.work_genres, coalesce(changes->'work_genres'->'saved', '[]'::jsonb)) r
        on conflict (work_id, genre_id) do update set is_primary = excluded.is_primary
        returning *
    ) select result || jsonb_build_object('work_genres', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.work_instruments (work_id, instrument_id, notes, user_id)
        select r.work_id, r.instrument_id, r.notes, auth.uid()
        from jsonb_populate_recordset(null::public.work_instruments, coalesce(changes->'work_instruments'->'saved', '[]'::jsonb)) r
        on conflict (work_id, instrument_id) do update set notes = excluded.notes
        returning *
    ) select result || jsonb_build_object('work_instruments', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.work_links (id, work_id, url, label, user_id)
        select r.id, r.work_id, r.url, r.label, auth.uid()
        from jsonb_populate_recordset(null::public.work_links, coalesce(changes->'work_links'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set work_id = excluded.work_id, url = excluded.url, label = excluded.label
        returning *
    ) select result || jsonb_build_object('work_links', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.work_versions (
            id, work_id, label, conductor, ensemble, performers, city, venue,
            performance_date, performance_year, is_live, release_year, notes, user_id
        )
        select r.id, r.work_id, r.label, r.conductor, r.ensemble, r.performers,
            r.city, r.venue, r.performance_date, r.performance_year, r.is_live, r.release_year, r.notes, auth.uid()
        from jsonb_populate_recordset(null::public.work_versions, coalesce(changes->'work_versions'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set
            work_id = excluded.work_id, label = excluded.label, conductor = excluded.conductor,
            ensemble = excluded.ensemble, performers = excluded.performers,
            city = excluded.city, venue = excluded.venue, performance_date = excluded.performance_date,
            performance_year = excluded.performance_year, is_live = excluded.is_live,
            release_year = excluded.release_year, notes = excluded.notes
        returning *
    ) select result || jsonb_build_object('work_versions', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.listening_entries (id, work_id, work_version_id, attended_in_person, rating, listened_at, notes, user_id)
        select r.id, r.work_id, r.work_version_id, r.attended_in_person, r.rating, r.listened_at, r.notes, auth.uid()
        from jsonb_populate_recordset(null::public.listening_entries, coalesce(changes->'listening_entries'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set work_id = excluded.work_id, work_version_id = excluded.work_version_id,
            attended_in_person = excluded.attended_in_person, rating = excluded.rating, listened_at = excluded.listened_at, notes = excluded.notes
        returning *
    ) select result || jsonb_build_object('listening_entries', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;
    with saved as (
        insert into public.artist_links (id, artist_id, url, label, user_id)
        select r.id, r.artist_id, r.url, r.label, auth.uid()
        from jsonb_populate_recordset(null::public.artist_links, coalesce(changes->'artist_links'->'saved', '[]'::jsonb)) r
        on conflict (id) do update set artist_id = excluded.artist_id, url = excluded.url, label = excluded.label
        returning *
    ) select result || jsonb_build_object('artist_links', coalesce(jsonb_agg(to_jsonb(saved)), '[]'::jsonb)) into result from saved;

    -- Deleting a version keeps the listen and clears its version reference.
    with detached as (
        update public.listening_entries t set work_version_id = null
        from jsonb_populate_recordset(null::public.work_versions, coalesce(changes->'work_versions'->'deleted', '[]'::jsonb)) r
        where t.work_version_id = r.id and t.work_id = r.work_id
        returning t.*
    ) select jsonb_set(result, '{listening_entries}',
        (result->'listening_entries') || coalesce(jsonb_agg(to_jsonb(detached)), '[]'::jsonb))
      into result from detached;

    delete from public.work_versions t
    using jsonb_populate_recordset(null::public.work_versions, coalesce(changes->'work_versions'->'deleted', '[]'::jsonb)) r
    where t.id = r.id and t.work_id = r.work_id;

    -- Link-only changes also update the artist's last-modified time.
    with touched as (
        update public.artists a set updated_at = now()
        where (
            a.id = any(removed_link_artist_ids) or a.id in (
                select (entry->>'artist_id')::uuid from jsonb_array_elements(result->'artist_links') entry
            )
        ) and not exists (
            select 1 from jsonb_array_elements(result->'artists') entry
            where (entry->>'id')::uuid = a.id
        )
        returning a.*
    ) select jsonb_set(result, '{artists}',
        (result->'artists') || coalesce(jsonb_agg(to_jsonb(touched)), '[]'::jsonb))
      into result from touched;

    -- Related edits also change the work's last-modified time.
    with touched as (
        update public.works a set updated_at = now()
        where a.id in (
            select (entry->>'work_id')::uuid
            from jsonb_each(changes) change
            cross join lateral jsonb_array_elements(
                coalesce(change.value->'saved', '[]'::jsonb) ||
                coalesce(change.value->'deleted', '[]'::jsonb)
            ) entry
            where change.key in ('work_artists', 'work_genres',
                'work_instruments', 'work_links', 'work_versions', 'listening_entries')
        )
        returning a.*
    ) select jsonb_set(result, '{works}',
        (result->'works') || coalesce(jsonb_agg(to_jsonb(touched)), '[]'::jsonb))
      into result from touched;

    return result;
end;
$$;
revoke all on function public.save_library_changes(jsonb) from public, anon;
grant execute on function public.save_library_changes(jsonb) to authenticated;
