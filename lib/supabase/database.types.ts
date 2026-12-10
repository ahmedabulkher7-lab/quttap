
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "invites": {
                  Row: {
                    "code": string,"created_at": string,"expires_at": string,"id": string,"kind": Database["public"]['Enums']["invite_kind"],"revoked_at": string | null,"student_id": string | null,"student_is_minor": boolean,"teacher_id": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"created_at"?: string,"expires_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["invite_kind"],"revoked_at"?: string | null,"student_id"?: string | null,"student_is_minor"?: boolean,"teacher_id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"expires_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["invite_kind"],"revoked_at"?: string | null,"student_id"?: string | null,"student_is_minor"?: boolean,"teacher_id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invites_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invites_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"parent_links": {
                  Row: {
                    "consent_at": string,"parent_id": string,"student_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at": string,"parent_id": string,"student_id": string
                  }
                  Update: {
                    "consent_at"?: string,"parent_id"?: string,"student_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "parent_links_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "parent_links_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"is_minor": boolean,"preferred_reciter_id": string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name": string,"id": string,"is_minor"?: boolean,"preferred_reciter_id"?: string | null,"role": Database["public"]['Enums']["user_role"]
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"is_minor"?: boolean,"preferred_reciter_id"?: string | null,"role"?: Database["public"]['Enums']["user_role"]
                  }
                  Relationships: [
                    
                  ]
                },"teacher_accounts": {
                  Row: {
                    "active_until": string,"plan": string,"status": Database["public"]['Enums']["teacher_status"],"teacher_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_until": string,"plan"?: string,"status"?: Database["public"]['Enums']["teacher_status"],"teacher_id": string,"updated_at"?: string
                  }
                  Update: {
                    "active_until"?: string,"plan"?: string,"status"?: Database["public"]['Enums']["teacher_status"],"teacher_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teacher_accounts_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teacher_students": {
                  Row: {
                    "joined_at": string,"removed_at": string | null,"status": Database["public"]['Enums']["link_status"],"student_id": string,"teacher_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"removed_at"?: string | null,"status"?: Database["public"]['Enums']["link_status"],"student_id": string,"teacher_id": string
                  }
                  Update: {
                    "joined_at"?: string,"removed_at"?: string | null,"status"?: Database["public"]['Enums']["link_status"],"student_id"?: string,"teacher_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teacher_students_student_id_fkey"
      columns: ["student_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teacher_students_teacher_id_fkey"
      columns: ["teacher_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "invite_preview":
{ Args: { "p_code": string }; Returns: {
              "kind": Database["public"]['Enums']["invite_kind"],"student_name": string,"teacher_name": string,"valid": boolean
            }[]
                           },
"redeem_invite":
{ Args: { "p_code": string,"p_parent_consent"?: boolean }; Returns: Json
                           },
"teacher_is_active":
{ Args: { "teacher"?: string }; Returns: boolean
                           }
          }
          Enums: {
            "invite_kind": "student"|"parent","link_status": "active"|"removed","teacher_status": "trial"|"active"|"expired","user_role": "teacher"|"student"|"parent"|"admin"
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
            "invite_kind": ["student", "parent"],"link_status": ["active", "removed"],"teacher_status": ["trial", "active", "expired"],"user_role": ["teacher", "student", "parent", "admin"]
          }
        },"quran": {
          Enums: {
            
          }
        }
} as const
