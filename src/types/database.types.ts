export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      work_artists: {
        Row: {
          work_id: string;
          artist_id: string;
          created_at: string;
          position: number;
          role: Database["public"]["Enums"]["artist_role"];
          user_id: string;
        };
        Insert: {
          work_id: string;
          artist_id: string;
          created_at?: string;
          position?: number;
          role?: Database["public"]["Enums"]["artist_role"];
          user_id?: string;
        };
        Update: {
          work_id?: string;
          artist_id?: string;
          created_at?: string;
          position?: number;
          role?: Database["public"]["Enums"]["artist_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_artists_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "work_artists_artist_id_user_id_fkey";
            columns: ["artist_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      work_genres: {
        Row: {
          work_id: string;
          created_at: string;
          genre_id: string;
          is_primary: boolean;
          user_id: string;
        };
        Insert: {
          work_id: string;
          created_at?: string;
          genre_id: string;
          is_primary?: boolean;
          user_id?: string;
        };
        Update: {
          work_id?: string;
          created_at?: string;
          genre_id?: string;
          is_primary?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_genres_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "work_genres_genre_id_user_id_fkey";
            columns: ["genre_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "genres";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      work_instruments: {
        Row: {
          work_id: string;
          created_at: string;
          instrument_id: string;
          notes: string | null;
          user_id: string;
        };
        Insert: {
          work_id: string;
          created_at?: string;
          instrument_id: string;
          notes?: string | null;
          user_id?: string;
        };
        Update: {
          work_id?: string;
          created_at?: string;
          instrument_id?: string;
          notes?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_instruments_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "work_instruments_instrument_id_user_id_fkey";
            columns: ["instrument_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "instruments";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      work_links: {
        Row: {
          work_id: string;
          created_at: string;
          id: string;
          label: string | null;
          url: string;
          user_id: string;
        };
        Insert: {
          work_id: string;
          created_at?: string;
          id?: string;
          label?: string | null;
          url: string;
          user_id?: string;
        };
        Update: {
          work_id?: string;
          created_at?: string;
          id?: string;
          label?: string | null;
          url?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_links_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      work_versions: {
        Row: {
          city: string | null;
          conductor: string | null;
          created_at: string;
          ensemble: string | null;
          id: string;
          is_live: boolean | null;
          label: string;
          notes: string | null;
          performance_date: string | null;
          performance_year: number | null;
          performers: string[] | null;
          release_year: number | null;
          updated_at: string;
          user_id: string;
          venue: string | null;
          work_id: string;
        };
        Insert: {
          city?: string | null;
          conductor?: string | null;
          created_at?: string;
          ensemble?: string | null;
          id?: string;
          is_live?: boolean | null;
          label: string;
          notes?: string | null;
          performance_date?: string | null;
          performance_year?: number | null;
          performers?: string[] | null;
          release_year?: number | null;
          updated_at?: string;
          user_id?: string;
          venue?: string | null;
          work_id: string;
        };
        Update: {
          city?: string | null;
          conductor?: string | null;
          created_at?: string;
          ensemble?: string | null;
          id?: string;
          is_live?: boolean | null;
          label?: string;
          notes?: string | null;
          performance_date?: string | null;
          performance_year?: number | null;
          performers?: string[] | null;
          release_year?: number | null;
          updated_at?: string;
          user_id?: string;
          venue?: string | null;
          work_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "work_versions_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      works: {
        Row: {
          musical_key: string | null;
          catalog_number: string | null;
          artwork_url: string | null;
          created_at: string;
          id: string;
          musicbrainz_release_group_id: string | null;
          record_label: string | null;
          release_year: number | null;
          sort_title: string | null;
          title: string;
          updated_at: string;
          user_id: string;
          vinyl_status: Database["public"]["Enums"]["vinyl_status"] | null;
        };
        Insert: {
          musical_key?: string | null;
          catalog_number?: string | null;
          artwork_url?: string | null;
          created_at?: string;
          id?: string;
          musicbrainz_release_group_id?: string | null;
          record_label?: string | null;
          release_year?: number | null;
          sort_title?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
          vinyl_status?: Database["public"]["Enums"]["vinyl_status"] | null;
        };
        Update: {
          musical_key?: string | null;
          catalog_number?: string | null;
          artwork_url?: string | null;
          created_at?: string;
          id?: string;
          musicbrainz_release_group_id?: string | null;
          record_label?: string | null;
          release_year?: number | null;
          sort_title?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
          vinyl_status?: Database["public"]["Enums"]["vinyl_status"] | null;
        };
        Relationships: [];
      };
      artist_links: {
        Row: {
          artist_id: string;
          created_at: string;
          id: string;
          label: string | null;
          url: string;
          user_id: string;
        };
        Insert: {
          artist_id: string;
          created_at?: string;
          id?: string;
          label?: string | null;
          url: string;
          user_id?: string;
        };
        Update: {
          artist_id?: string;
          created_at?: string;
          id?: string;
          label?: string | null;
          url?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artist_links_artist_id_user_id_fkey";
            columns: ["artist_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "artists";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      artists: {
        Row: {
          country: string | null;
          legacy_country: string | null;
          created_at: string;
          id: string;
          musicbrainz_id: string | null;
          name: string;
          photo_url: string | null;
          sort_name: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          country?: string | null;
          legacy_country?: string | null;
          created_at?: string;
          id?: string;
          musicbrainz_id?: string | null;
          name: string;
          photo_url?: string | null;
          sort_name?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          country?: string | null;
          legacy_country?: string | null;
          created_at?: string;
          id?: string;
          musicbrainz_id?: string | null;
          name?: string;
          photo_url?: string | null;
          sort_name?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artists_country_fkey";
            columns: ["country"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["code"];
          },
        ];
      };
      countries: {
        Row: { aliases: string[]; code: string; name: string };
        Insert: { aliases?: string[]; code: string; name: string };
        Update: { aliases?: string[]; code?: string; name?: string };
        Relationships: [];
      };
      genre_parents: {
        Row: {
          user_id: string;
          parent_genre_id: string;
          child_genre_id: string;
        };
        Insert: {
          user_id?: string;
          parent_genre_id: string;
          child_genre_id: string;
        };
        Update: {
          user_id?: string;
          parent_genre_id?: string;
          child_genre_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "genre_parents_parent_genre_id_user_id_fkey";
            columns: ["parent_genre_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "genres";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "genre_parents_child_genre_id_user_id_fkey";
            columns: ["child_genre_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "genres";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      genres: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      instrument_categories: {
        Row: {
          category: Database["public"]["Enums"]["instrument_category"];
          instrument_id: string;
          user_id: string;
        };
        Insert: {
          category: Database["public"]["Enums"]["instrument_category"];
          instrument_id: string;
          user_id?: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["instrument_category"];
          instrument_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "instrument_categories_instrument_id_user_id_fkey";
            columns: ["instrument_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "instruments";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      image_assets: {
        Row: {
          byte_size: number;
          created_at: string;
          deleting_at: string | null;
          height: number;
          id: string;
          last_used_at: string;
          pipeline_version: number;
          public_url: string;
          ready_at: string | null;
          source_url: string;
          storage_path: string;
          user_id: string | null;
          width: number;
        };
        Insert: {
          byte_size: number;
          created_at?: string;
          deleting_at?: string | null;
          height: number;
          id: string;
          last_used_at?: string;
          pipeline_version: number;
          public_url: string;
          ready_at?: string | null;
          source_url: string;
          storage_path: string;
          user_id?: string | null;
          width: number;
        };
        Update: {
          byte_size?: number;
          created_at?: string;
          deleting_at?: string | null;
          height?: number;
          id?: string;
          last_used_at?: string;
          pipeline_version?: number;
          public_url?: string;
          ready_at?: string | null;
          source_url?: string;
          storage_path?: string;
          user_id?: string | null;
          width?: number;
        };
        Relationships: [];
      };
      instruments: {
        Row: {
          created_at: string;
          id: string;
          image_url: string | null;
          name: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          image_url?: string | null;
          name: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          image_url?: string | null;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      listening_entries: {
        Row: {
          attended_in_person: boolean | null;
          work_version_id: string | null;
          work_id: string;
          created_at: string;
          id: string;
          listened_at: string;
          notes: string | null;
          rating: number | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          attended_in_person?: boolean | null;
          work_version_id?: string | null;
          work_id: string;
          created_at?: string;
          id?: string;
          listened_at?: string;
          notes?: string | null;
          rating?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          attended_in_person?: boolean | null;
          work_version_id?: string | null;
          work_id?: string;
          created_at?: string;
          id?: string;
          listened_at?: string;
          notes?: string | null;
          rating?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listening_entries_work_id_user_id_fkey";
            columns: ["work_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "works";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "listening_entries_work_version_fkey";
            columns: ["work_id", "user_id", "work_version_id"];
            isOneToOne: false;
            referencedRelation: "work_versions";
            referencedColumns: ["work_id", "user_id", "id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_unused_image_assets: {
        Args: Record<PropertyKey, never>;
        Returns: { id: string; storage_path: string }[];
      };
      save_library_changes: { Args: { changes: Json }; Returns: Json };
    };
    Enums: {
      artist_role: "primary" | "featured" | "other";
      instrument_category:
        | "percussion"
        | "strings"
        | "woodwind"
        | "brass"
        | "keyboard"
        | "electronic"
        | "voice"
        | "other";
      vinyl_status: "owned" | "wishlisted";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      artist_role: ["primary", "featured", "other"],
      instrument_category: [
        "percussion",
        "strings",
        "woodwind",
        "brass",
        "keyboard",
        "electronic",
        "voice",
        "other",
      ],
      vinyl_status: ["owned", "wishlisted"],
    },
  },
} as const;
