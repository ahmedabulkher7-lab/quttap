
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"quran": {
          Tables: {
            "ayahs": {
                  Row: {
                    "ayah": number,"hizb": number,"juz": number,"page": number,"rub": number,"surah": number,"text_uthmani": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ayah": number,"hizb": number,"juz": number,"page": number,"rub": number,"surah": number,"text_uthmani": string
                  }
                  Update: {
                    "ayah"?: number,"hizb"?: number,"juz"?: number,"page"?: number,"rub"?: number,"surah"?: number,"text_uthmani"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ayahs_surah_fkey"
      columns: ["surah"]
isOneToOne: false
      referencedRelation: "surahs"
      referencedColumns: ["id"]
    }
                  ]
                },"mushaf_pages": {
                  Row: {
                    "lines": NonNullable<Json>,"page": number
                  }
                  ComputedFields: never
                  Insert: {
                    "lines": NonNullable<Json>,"page": number
                  }
                  Update: {
                    "lines"?: NonNullable<Json>,"page"?: number
                  }
                  Relationships: [
                    
                  ]
                },"reciters": {
                  Row: {
                    "audio_base_url": string,"enabled": boolean,"has_segments": boolean,"id": string,"license": string,"license_status": string,"name_ar": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audio_base_url": string,"enabled"?: boolean,"has_segments"?: boolean,"id": string,"license": string,"license_status"?: string,"name_ar": string,"source": string
                  }
                  Update: {
                    "audio_base_url"?: string,"enabled"?: boolean,"has_segments"?: boolean,"id"?: string,"license"?: string,"license_status"?: string,"name_ar"?: string,"source"?: string
                  }
                  Relationships: [
                    
                  ]
                },"surahs": {
                  Row: {
                    "ayah_count": number,"id": number,"name_ar": string,"revelation": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ayah_count": number,"id": number,"name_ar": string,"revelation": string
                  }
                  Update: {
                    "ayah_count"?: number,"id"?: number,"name_ar"?: string,"revelation"?: string
                  }
                  Relationships: [
                    
                  ]
                },"word_segments": {
                  Row: {
                    "ayah": number,"end_ms": number,"position": number,"reciter_id": string,"start_ms": number,"surah": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ayah": number,"end_ms": number,"position": number,"reciter_id": string,"start_ms": number,"surah": number
                  }
                  Update: {
                    "ayah"?: number,"end_ms"?: number,"position"?: number,"reciter_id"?: string,"start_ms"?: number,"surah"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "word_segments_reciter_id_fkey"
      columns: ["reciter_id"]
isOneToOne: false
      referencedRelation: "reciters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "word_segments_surah_ayah_position_fkey"
      columns: ["surah","ayah","position"]
isOneToOne: false
      referencedRelation: "words"
      referencedColumns: ["surah","ayah","position"]
    }
                  ]
                },"words": {
                  Row: {
                    "ayah": number,"line": number,"page": number,"position": number,"surah": number,"text_uthmani": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ayah": number,"line": number,"page": number,"position": number,"surah": number,"text_uthmani": string
                  }
                  Update: {
                    "ayah"?: number,"line"?: number,"page"?: number,"position"?: number,"surah"?: number,"text_uthmani"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "words_surah_ayah_fkey"
      columns: ["surah","ayah"]
isOneToOne: false
      referencedRelation: "ayahs"
      referencedColumns: ["surah","ayah"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        },"quran": {
          Enums: {
            
          }
        }
} as const
