import type { Enums } from "./database.types";

export type VinylStatus = Enums<"vinyl_status">;

export type ArtistRole = Enums<"artist_role">;
export type InstrumentCategory = Enums<"instrument_category">;

// A user's complete work, including its related library records.
export interface Work {
  id: string;
  title: string;
  /** Browser demo provenance; not a MusicBrainz identifier. */
  sourceId?: string;
  /** Import review suggestions; never saved as album associations automatically. */
  genreSuggestions?: { id: string; name: string }[];
  instrumentSuggestions?: { id: string; name: string }[];
  recordLabel?: string;
  vinylStatus?: VinylStatus | null;
  sortTitle: string | null;
  releaseYear: number | null;
  artworkUrl: string | null;
  musicbrainzReleaseGroupId: string | null;
  createdAt: string;
  updatedAt: string;

  artists: AlbumArtist[];
  genres: AlbumGenre[];
  instruments: AlbumInstrument[];
  links: AlbumLink[];
  listeningEntries: ListeningEntry[];
  musicalKey?: string | null;
  catalogNumber?: string | null;
  versions?: WorkVersion[];
}

export type Album = Work;

// An artist credit on an album, combining the artist record with the role and
// position stored on the album/artist link.
export type Artist = Pick<
  AlbumArtist,
  "id" | "name" | "sortName" | "country" | "musicbrainzId" | "photoUrl"
> & { links?: ExternalLink[]; createdAt?: string; updatedAt?: string };

export interface AlbumArtist {
  photoUrl?: string | null;
  id: string;
  musicbrainzId: string | null;
  name: string;
  sortName: string | null;
  country: string | null;
  role: ArtistRole;
  position: number;
}

export interface Genre {
  id: string;
  name: string;
  parentGenreIds: string[];
}

// An explicit album assignment; inherited membership is derived from the catalog.
// At most one genre per album is primary.
export interface AlbumGenre extends Genre {
  isPrimary: boolean;
}

// An instrument associated with an album, including its categories and any
// album-specific notes.
export interface Instrument {
  imageUrl?: string | null;
  id: string;
  name: string;
  categories: InstrumentCategory[];
}

export interface AlbumInstrument extends Instrument {
  notes: string | null;
}

// A user-supplied link attached to a catalog artist or album.
export interface ExternalLink {
  id: string;
  url: string;
  label: string | null;
}

export type AlbumLink = ExternalLink;

export interface WorkVersion {
  id: string;
  label: string;
  conductor?: string | null;
  ensemble?: string | null;
  performers?: string[] | null;
  city?: string | null;
  venue?: string | null;
  performanceDate?: string | null;
  performanceYear?: number | null;
  isLive?: boolean | null;
  releaseYear?: number | null;
  notes?: string | null;
}

// A single listening event for a work.
export interface ListeningEntry {
  id: string;
  rating: number | null;
  versionId?: string | null;
  attendedInPerson?: boolean | null;
  listenedAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
