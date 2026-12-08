import { test } from "node:test";
import assert from "node:assert/strict";
import { mapAlbum } from "../src/services/albumMapper.ts";
import { libraryDelta } from "../src/services/libraryDelta.ts";

const row = () => ({
  id: "album",
  title: "Title",
  sort_title: null,
  record_label: null,
  vinyl_status: null,
  release_year: null,
  artwork_url: null,
  musicbrainz_release_group_id: null,
  created_at: "created",
  updated_at: "updated",
  work_artists: [],
  work_genres: [],
  work_instruments: [],
  work_links: [],
  listening_entries: [],
  work_versions: [],
});

test("album mapper skips absent joins and keeps nullable album metadata", () => {
  const input = row();
  input.work_artists = [{ artists: null, position: 0, role: "primary" }];
  input.work_genres = [{ genres: null, is_primary: true }];
  input.work_instruments = [{ instruments: null, notes: null }];
  const result = mapAlbum(input);
  assert.deepEqual(result.artists, []);
  assert.deepEqual(result.genres, []);
  assert.deepEqual(result.instruments, []);
  assert.equal(result.recordLabel, undefined);
  assert.equal(result.releaseYear, null);
  assert.equal(result.vinylStatus, null);
  assert.equal(result.createdAt, "created");
  assert.equal(result.updatedAt, "updated");
});

test("album mapper preserves credit positions, primary genre ordering, instrument categories, and newest listens", () => {
  const input = row();
  input.work_artists = [2, 0, 1].map((position) => ({
    position,
    role: position === 0 ? "primary" : "featured",
    artists: {
      id: `artist${position}`,
      name: `Artist ${position}`,
      photo_url: "photo",
    },
  }));
  input.work_genres = [
    { genres: { id: "z", name: "Z", genre_parents: [] }, is_primary: true },
    {
      genres: { id: "b", name: "B", genre_parents: [{ parent_genre_id: "z" }] },
      is_primary: false,
    },
    {
      genres: { id: "a", name: "A", genre_parents: [{ parent_genre_id: "z" }] },
      is_primary: false,
    },
  ];
  input.work_instruments = ["Z", "A"].map((name) => ({
    notes: `${name} notes`,
    instruments: {
      id: name,
      name,
      image_url: "image",
      instrument_categories: [{ category: "brass" }],
    },
  }));
  input.work_links = [{ id: "link", url: "https://example.com", label: null }];
  input.listening_entries = ["2026-01-01", "2026-03-01", "2026-02-01"].map(
    (date) => ({
      id: date,
      listened_at: date,
      rating: 8,
      notes: null,
      created_at: date,
      updated_at: date,
    }),
  );
  const before = structuredClone(input);
  const result = mapAlbum(input);
  assert.deepEqual(
    result.artists.map((artist) => artist.position),
    [0, 1, 2],
  );
  assert.equal(result.artists[1].role, "featured");
  assert.deepEqual(
    result.genres.map((genre) => genre.id),
    ["z", "a", "b"],
  );
  assert.deepEqual(result.genres[1].parentGenreIds, ["z"]);
  assert.deepEqual(
    result.instruments.map((instrument) => instrument.name),
    ["A", "Z"],
  );
  assert.deepEqual(result.instruments[0].categories, ["brass"]);
  assert.equal(result.instruments[0].notes, "A notes");
  assert.deepEqual(result.links, input.work_links);
  assert.deepEqual(
    result.listeningEntries.map((entry) => entry.listenedAt),
    ["2026-03-01", "2026-02-01", "2026-01-01"],
  );
  assert.deepEqual(input, before);
});

test("album mapper preserves owned and wishlisted vinyl status", () => {
  for (const vinyl_status of ["owned", "wishlisted"]) {
    assert.equal(
      mapAlbum({ ...row(), vinyl_status }).vinylStatus,
      vinyl_status,
    );
  }
});

test("version details round trip through work reads and listen saves", () => {
  const version = {
    id: "version",
    label: "Concert",
    conductor: null,
    ensemble: "City Orchestra",
    performers: ["Soloist"],
    city: "Boston",
    venue: null,
    performance_date: null,
    performance_year: 2026,
    is_live: true,
    release_year: null,
    notes: null,
  };
  const album = mapAlbum({
    ...row(),
    musical_key: "C minor",
    catalog_number: "Op. 67",
    work_versions: [version],
    listening_entries: [
      {
        id: "listen",
        work_version_id: version.id,
        attended_in_person: true,
        rating: null,
        listened_at: "2026-12-01",
        notes: null,
        created_at: "created",
        updated_at: "updated",
      },
    ],
  });
  const empty = { albums: [], artists: [], genres: [], instruments: [] };
  const delta = libraryDelta(empty, { ...empty, albums: [album] });

  assert.equal(delta.works.saved[0].musical_key, "C minor");
  assert.equal(delta.works.saved[0].catalog_number, "Op. 67");
  assert.deepEqual(delta.work_versions.saved, [
    { ...version, work_id: album.id },
  ]);
  assert.equal(delta.listening_entries.saved[0].work_id, album.id);
  assert.equal(delta.listening_entries.saved[0].work_version_id, version.id);
  assert.equal(delta.listening_entries.saved[0].attended_in_person, true);
});
