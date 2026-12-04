export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_calls: {
        Row: {
          created_at: string
          duration_ms: number
          endpoint: string
          id: string
          input: NonNullable<Json>
          output: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number
          endpoint: string
          id?: string
          input: NonNullable<Json>
          output?: Json | null
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_ms?: number
          endpoint?: string
          id?: string
          input?: NonNullable<Json>
          output?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: string
          mock_ai: boolean
        }
        ComputedFields: never
        Insert: {
          id: string
          mock_ai?: boolean
        }
        Update: {
          id?: string
          mock_ai?: boolean
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          edited: Json | null
          entity_id: string
          id: string
          original: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          edited?: Json | null
          entity_id: string
          id?: string
          original?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          edited?: Json | null
          entity_id?: string
          id?: string
          original?: Json | null
        }
        Relationships: []
      }
      challenges: {
        Row: {
          ai_original: NonNullable<Json>
          company: string
          content: NonNullable<Json>
          created_at: string
          deadline: string
          description: string
          domain: string
          estimated_hours: number
          id: string
          is_demo: boolean
          owner_id: string | null
          requirement_id: string | null
          reviewer_id: string | null
          skill_ids: string[]
          status: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          ai_original: NonNullable<Json>
          company: string
          content: NonNullable<Json>
          created_at?: string
          deadline: string
          description: string
          domain: string
          estimated_hours: number
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          requirement_id?: string | null
          reviewer_id?: string | null
          skill_ids?: string[]
          status?: string
          title: string
          type?: string
        }
        Update: {
          ai_original?: NonNullable<Json>
          company?: string
          content?: NonNullable<Json>
          created_at?: string
          deadline?: string
          description?: string
          domain?: string
          estimated_hours?: number
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          requirement_id?: string | null
          reviewer_id?: string | null
          skill_ids?: string[]
          status?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenges_requirement_id_fkey"
            columns: ["requirement_id"]
            isOneToOne: false
            referencedRelation: "requirements"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          description: string
          id: string
          is_demo: boolean
          name: string
          owner_id: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          is_demo?: boolean
          name: string
          owner_id?: string | null
        }
        Update: {
          description?: string
          id?: string
          is_demo?: boolean
          name?: string
          owner_id?: string | null
        }
        Relationships: []
      }
      demo_people: {
        Row: {
          domain: string
          example_evidence: NonNullable<Json>
          id: string
          name: string
          role: string
        }
        ComputedFields: never
        Insert: {
          domain: string
          example_evidence?: NonNullable<Json>
          id: string
          name: string
          role: string
        }
        Update: {
          domain?: string
          example_evidence?: NonNullable<Json>
          id?: string
          name?: string
          role?: string
        }
        Relationships: []
      }
      demo_submissions: {
        Row: {
          ai_assessment: NonNullable<Json>
          challenge_id: string | null
          human_assessment: NonNullable<Json>
          id: string
          reflection: NonNullable<Json>
          status: string
          student_id: string | null
          summary: string
        }
        ComputedFields: never
        Insert: {
          ai_assessment: NonNullable<Json>
          challenge_id?: string | null
          human_assessment: NonNullable<Json>
          id: string
          reflection: NonNullable<Json>
          status: string
          student_id?: string | null
          summary: string
        }
        Update: {
          ai_assessment?: NonNullable<Json>
          challenge_id?: string | null
          human_assessment?: NonNullable<Json>
          id?: string
          reflection?: NonNullable<Json>
          status?: string
          student_id?: string | null
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_submissions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demo_submissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "demo_people"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence: {
        Row: {
          challenge_title: string
          created_at: string
          domain: string
          id: string
          level: string
          reviewer_id: string
          skill_id: string
          status: string
          student_id: string
          submission_id: string | null
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          challenge_title: string
          created_at?: string
          domain: string
          id?: string
          level?: string
          reviewer_id: string
          skill_id: string
          status: string
          student_id: string
          submission_id?: string | null
          visible?: boolean
        }
        Update: {
          challenge_title?: string
          created_at?: string
          domain?: string
          id?: string
          level?: string
          reviewer_id?: string
          skill_id?: string
          status?: string
          student_id?: string
          submission_id?: string | null
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "evidence_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      linked_connections: {
        Row: {
          account_label: string
          created_at: string
          external_account_id: string | null
          id: string
          provider: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          account_label: string
          created_at?: string
          external_account_id?: string | null
          id?: string
          provider: string
          student_id: string
        }
        Update: {
          account_label?: string
          created_at?: string
          external_account_id?: string | null
          id?: string
          provider?: string
          student_id?: string
        }
        Relationships: []
      }
      linked_work: {
        Row: {
          connection_id: string | null
          created_at: string
          description: string
          external_id: string
          id: string
          metadata: NonNullable<Json>
          review_status: string
          reviewer_id: string | null
          student_id: string
          title: string
          type: string
          url: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          connection_id?: string | null
          created_at?: string
          description?: string
          external_id: string
          id?: string
          metadata?: NonNullable<Json>
          review_status?: string
          reviewer_id?: string | null
          student_id: string
          title: string
          type: string
          url?: string
          visible?: boolean
        }
        Update: {
          connection_id?: string | null
          created_at?: string
          description?: string
          external_id?: string
          id?: string
          metadata?: NonNullable<Json>
          review_status?: string
          reviewer_id?: string | null
          student_id?: string
          title?: string
          type?: string
          url?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "linked_work_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "linked_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_notes: {
        Row: {
          created_at: string
          id: string
          not_sufficient: boolean
          owner_id: string
          requirement_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          not_sufficient?: boolean
          owner_id: string
          requirement_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          not_sufficient?: boolean
          owner_id?: string
          requirement_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_notes_requirement_id_fkey"
            columns: ["requirement_id"]
            isOneToOne: false
            referencedRelation: "requirements"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string
          display_name: string
          domain: string
          id: string
          subject_tags: string[]
        }
        ComputedFields: never
        Insert: {
          bio?: string
          display_name?: string
          domain?: string
          id: string
          subject_tags?: string[]
        }
        Update: {
          bio?: string
          display_name?: string
          domain?: string
          id?: string
          subject_tags?: string[]
        }
        Relationships: []
      }
      requirements: {
        Row: {
          company_id: string | null
          created_at: string
          description: string
          id: string
          is_demo: boolean
          owner_id: string | null
          skills: NonNullable<Json>
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          description: string
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          skills?: NonNullable<Json>
          status?: string
          title: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          description?: string
          id?: string
          is_demo?: boolean
          owner_id?: string | null
          skills?: NonNullable<Json>
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "requirements_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          ai_assessment: Json | null
          challenge_id: string
          checkpoint_note: string
          created_at: string
          file_path: string | null
          file_text: string | null
          human_assessment: Json | null
          id: string
          reflection: NonNullable<Json>
          repo_url: string | null
          reviewer_id: string | null
          status: string
          student_id: string
          summary: string
          supervisor_observations: string
        }
        ComputedFields: never
        Insert: {
          ai_assessment?: Json | null
          challenge_id: string
          checkpoint_note?: string
          created_at?: string
          file_path?: string | null
          file_text?: string | null
          human_assessment?: Json | null
          id?: string
          reflection: NonNullable<Json>
          repo_url?: string | null
          reviewer_id?: string | null
          status?: string
          student_id: string
          summary: string
          supervisor_observations?: string
        }
        Update: {
          ai_assessment?: Json | null
          challenge_id?: string
          checkpoint_note?: string
          created_at?: string
          file_path?: string | null
          file_text?: string | null
          human_assessment?: Json | null
          id?: string
          reflection?: NonNullable<Json>
          repo_url?: string | null
          reviewer_id?: string | null
          status?: string
          student_id?: string
          summary?: string
          supervisor_observations?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      work_skill_suggestions: {
        Row: {
          confidence: string
          created_at: string
          evidence: string
          id: string
          level: string
          reviewer_id: string | null
          skill_id: string
          status: string
          student_id: string
          work_id: string
        }
        ComputedFields: never
        Insert: {
          confidence: string
          created_at?: string
          evidence: string
          id?: string
          level: string
          reviewer_id?: string | null
          skill_id: string
          status?: string
          student_id: string
          work_id: string
        }
        Update: {
          confidence?: string
          created_at?: string
          evidence?: string
          id?: string
          level?: string
          reviewer_id?: string | null
          skill_id?: string
          status?: string
          student_id?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_skill_suggestions_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_skill_suggestions_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "linked_work"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_submission: {
        Args: {
          _assessment: Json
          _reviewer_id: string
          _submission_id: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      request_work_review: { Args: { _work_id: string }; Returns: undefined }
      review_linked_work: { Args: { _work_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "student" | "company" | "reviewer" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["student", "company", "reviewer", "admin"],
    },
  },
} as const
