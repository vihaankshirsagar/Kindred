export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"community_groups": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"feedback": {
                  Row: {
                    "author_id": string,"comment": string,"created_at": string,"id": string,"interaction_id": string,"rating": number,"recipient_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"comment"?: string,"created_at"?: string,"id"?: string,"interaction_id": string,"rating": number,"recipient_id": string
                  }
                  Update: {
                    "author_id"?: string,"comment"?: string,"created_at"?: string,"id"?: string,"interaction_id"?: string,"rating"?: number,"recipient_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "feedback_interaction_id_fkey"
      columns: ["interaction_id"]
isOneToOne: false
      referencedRelation: "help_interactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "feedback_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"help_interactions": {
                  Row: {
                    "cancelled_at": string | null,"completed_at": string | null,"created_at": string,"helper_completed_at": string | null,"helper_id": string,"hours": number | null,"id": string,"match_id": string,"request_id": string,"requester_id": string,"started_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"helper_completed_at"?: string | null,"helper_id": string,"hours"?: number | null,"id"?: string,"match_id": string,"request_id": string,"requester_id": string,"started_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"helper_completed_at"?: string | null,"helper_id"?: string,"hours"?: number | null,"id"?: string,"match_id"?: string,"request_id"?: string,"requester_id"?: string,"started_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "help_interactions_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_interactions_match_id_fkey"
      columns: ["match_id"]
isOneToOne: true
      referencedRelation: "matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_interactions_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "help_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_interactions_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"help_offers": {
                  Row: {
                    "active": boolean,"availability": (string)[],"category": string,"community_group_id": string | null,"created_at": string,"description": string,"formats": (string)[],"helper_id": string,"id": string,"max_hours_per_week": number,"moderation_status": string,"skills": (string)[],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"availability": (string)[],"category": string,"community_group_id"?: string | null,"created_at"?: string,"description": string,"formats": (string)[],"helper_id": string,"id"?: string,"max_hours_per_week"?: number,"moderation_status"?: string,"skills"?: (string)[],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"availability"?: (string)[],"category"?: string,"community_group_id"?: string | null,"created_at"?: string,"description"?: string,"formats"?: (string)[],"helper_id"?: string,"id"?: string,"max_hours_per_week"?: number,"moderation_status"?: string,"skills"?: (string)[],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "help_offers_community_group_id_fkey"
      columns: ["community_group_id"]
isOneToOne: false
      referencedRelation: "community_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_offers_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"help_requests": {
                  Row: {
                    "ai_assisted": boolean,"availability": (string)[],"category": string,"community_group_id": string | null,"completed_at": string | null,"created_at": string,"description": string,"formats": (string)[],"id": string,"moderation_status": string,"requester_id": string,"skills_needed": (string)[],"status": string,"tags": (string)[],"title": string,"updated_at": string,"urgency": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_assisted"?: boolean,"availability": (string)[],"category": string,"community_group_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"description": string,"formats": (string)[],"id"?: string,"moderation_status"?: string,"requester_id": string,"skills_needed"?: (string)[],"status"?: string,"tags"?: (string)[],"title": string,"updated_at"?: string,"urgency"?: string
                  }
                  Update: {
                    "ai_assisted"?: boolean,"availability"?: (string)[],"category"?: string,"community_group_id"?: string | null,"completed_at"?: string | null,"created_at"?: string,"description"?: string,"formats"?: (string)[],"id"?: string,"moderation_status"?: string,"requester_id"?: string,"skills_needed"?: (string)[],"status"?: string,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"urgency"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "help_requests_community_group_id_fkey"
      columns: ["community_group_id"]
isOneToOne: false
      referencedRelation: "community_groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "help_requests_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"interaction_messages": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"interaction_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"id"?: string,"interaction_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"interaction_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "interaction_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "interaction_messages_interaction_id_fkey"
      columns: ["interaction_id"]
isOneToOne: false
      referencedRelation: "help_interactions"
      referencedColumns: ["id"]
    }
                  ]
                },"kindness_connections": {
                  Row: {
                    "category": string | null,"created_at": string,"depth": number,"helper_id": string,"id": string,"interaction_id": string,"parent_id": string | null,"recipient_id": string,"request_id": string | null,"root_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"depth"?: number,"helper_id": string,"id"?: string,"interaction_id": string,"parent_id"?: string | null,"recipient_id": string,"request_id"?: string | null,"root_id": string
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"depth"?: number,"helper_id"?: string,"id"?: string,"interaction_id"?: string,"parent_id"?: string | null,"recipient_id"?: string,"request_id"?: string | null,"root_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "kindness_connections_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kindness_connections_interaction_id_fkey"
      columns: ["interaction_id"]
isOneToOne: true
      referencedRelation: "help_interactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kindness_connections_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "kindness_connections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kindness_connections_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kindness_connections_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "help_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "kindness_connections_root_id_fkey"
      columns: ["root_id"]
isOneToOne: false
      referencedRelation: "kindness_connections"
      referencedColumns: ["id"]
    }
                  ]
                },"matches": {
                  Row: {
                    "created_at": string,"helper_id": string,"id": string,"initiated_by": string,"message": string,"offer_id": string | null,"request_id": string,"score": number | null,"score_breakdown": Json | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"helper_id": string,"id"?: string,"initiated_by": string,"message"?: string,"offer_id"?: string | null,"request_id": string,"score"?: number | null,"score_breakdown"?: Json | null,"status": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"helper_id"?: string,"id"?: string,"initiated_by"?: string,"message"?: string,"offer_id"?: string | null,"request_id"?: string,"score"?: number | null,"score_breakdown"?: Json | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matches_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "help_offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matches_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "help_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"body": string,"created_at": string,"id": string,"link": string | null,"read_at": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "availability": (string)[],"avatar_hue": number,"avatar_path": string | null,"banner": string,"bio": string,"community_group_id": string | null,"created_at": string,"display_name": string,"formats": (string)[],"headline": string,"id": string,"intent": string,"interests": (string)[],"is_admin": boolean,"is_demo": boolean,"onboarded": boolean,"pronouns": string,"show_history": boolean,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "availability"?: (string)[],"avatar_hue"?: number,"avatar_path"?: string | null,"banner"?: string,"bio"?: string,"community_group_id"?: string | null,"created_at"?: string,"display_name": string,"formats"?: (string)[],"headline"?: string,"id": string,"intent"?: string,"interests"?: (string)[],"is_admin"?: boolean,"is_demo"?: boolean,"onboarded"?: boolean,"pronouns"?: string,"show_history"?: boolean,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "availability"?: (string)[],"avatar_hue"?: number,"avatar_path"?: string | null,"banner"?: string,"bio"?: string,"community_group_id"?: string | null,"created_at"?: string,"display_name"?: string,"formats"?: (string)[],"headline"?: string,"id"?: string,"intent"?: string,"interests"?: (string)[],"is_admin"?: boolean,"is_demo"?: boolean,"onboarded"?: boolean,"pronouns"?: string,"show_history"?: boolean,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_community_group_id_fkey"
      columns: ["community_group_id"]
isOneToOne: false
      referencedRelation: "community_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"details": string,"id": string,"reason": string,"reporter_id": string,"resolution_note": string,"resolved_at": string | null,"resolved_by": string | null,"status": string,"target_offer_id": string | null,"target_request_id": string | null,"target_type": string,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string,"id"?: string,"reason": string,"reporter_id": string,"resolution_note"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"target_offer_id"?: string | null,"target_request_id"?: string | null,"target_type": string,"target_user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"details"?: string,"id"?: string,"reason"?: string,"reporter_id"?: string,"resolution_note"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"target_offer_id"?: string | null,"target_request_id"?: string | null,"target_type"?: string,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_offer_id_fkey"
      columns: ["target_offer_id"]
isOneToOne: false
      referencedRelation: "help_offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_request_id_fkey"
      columns: ["target_request_id"]
isOneToOne: false
      referencedRelation: "help_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"skills": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"id"?: string,"name": string,"slug": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_skills": {
                  Row: {
                    "created_at": string,"skill_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"skill_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"skill_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_skills_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_skills_user_id_fkey"
      columns: ["user_id"]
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
            "_accept_match":
{ Args: { "p_actor": string,"p_match": string }; Returns: string
                           },
"_display_name":
{ Args: { "p_user": string }; Returns: string
                           },
"_notify":
{ Args: { "p_actor": string,"p_body": string,"p_link": string,"p_title": string,"p_type": string,"p_user": string }; Returns: undefined
                           },
"_refresh_request_status":
{ Args: { "p_request": string }; Returns: undefined
                           },
"_require_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"accept_match":
{ Args: { "p_match_id": string }; Returns: string
                           },
"admin_resolve_report":
{ Args: { "p_action": string,"p_note"?: string,"p_report_id": string }; Returns: undefined
                           },
"cancel_request":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"confirm_completion":
{ Args: { "p_interaction_id": string }; Returns: string
                           },
"decline_match":
{ Args: { "p_match_id": string }; Returns: undefined
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"get_community_impact":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_user_impact":
{ Args: { "p_user": string }; Returns: Json
                           },
"invite_helper":
{ Args: { "p_breakdown"?: Json,"p_helper_id": string,"p_request_id": string,"p_score"?: number }; Returns: string
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_blocked_pair":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_interaction_participant":
{ Args: { "p_interaction": string,"p_user": string }; Returns: boolean
                           },
"is_request_helper":
{ Args: { "p_request": string,"p_user": string }; Returns: boolean
                           },
"is_request_owner":
{ Args: { "p_request": string,"p_user": string }; Returns: boolean
                           },
"leave_feedback":
{ Args: { "p_comment"?: string,"p_interaction_id": string,"p_rating": number }; Returns: string
                           },
"mark_helper_complete":
{ Args: { "p_hours": number,"p_interaction_id": string }; Returns: undefined
                           },
"notify_opportunities":
{ Args: { "p_helper_ids": (string)[],"p_request_id": string }; Returns: number
                           },
"offer_help":
{ Args: { "p_message"?: string,"p_offer_id"?: string,"p_request_id": string }; Returns: string
                           },
"reopen_interaction":
{ Args: { "p_interaction_id": string }; Returns: undefined
                           },
"respond_to_invitation":
{ Args: { "p_accept": boolean,"p_match_id": string }; Returns: string
                           },
"shares_match":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"start_interaction":
{ Args: { "p_interaction_id": string }; Returns: undefined
                           },
"submit_report":
{ Args: { "p_details"?: string,"p_reason": string,"p_target_id": string,"p_target_type": string }; Returns: string
                           },
"valid_availability":
{ Args: { "a": (string)[] }; Returns: boolean
                           },
"valid_category":
{ Args: { "c": string }; Returns: boolean
                           },
"valid_formats":
{ Args: { "f": (string)[] }; Returns: boolean
                           },
"withdraw_match":
{ Args: { "p_match_id": string }; Returns: undefined
                           }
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
