export type VotingStatus = 'draft' | 'in_progress' | 'closed'
export type EntryLabel = 'grupos' | 'participantes'

export interface ProfileRow {
  id: string
  email: string
  full_name: string | null
  created_at: string
  updated_at: string
}

export interface AdminEmailRow {
  id: string
  email: string
  invited_by: string | null
  created_at: string
}

export interface VotingRow {
  id: string
  owner_id: string
  name: string
  slug: string
  code: string
  tagline: string
  description: string
  status: VotingStatus
  entry_label: EntryLabel
  access_mode: string
  score_scale: string
  score_interval: string
  score_calculation: string
  starts_at: string | null
  ends_at: string | null
  short_code: string | null
  banca_min_raters: number
  copilot_min_raters: number
  created_at: string
  updated_at: string
}

export interface GroupRow {
  id: string
  voting_id: string
  position: number
  name: string
  tagline: string
  modality: string
  color: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CriterionRow {
  id: string
  voting_id: string
  position: number
  name: string
  description: string
  weight: number
  evaluator_profile: 'banca' | 'mentores' | 'gestores'
  input_kind: 'score' | 'rubric' | 'attendance' | 'questions'
  created_at: string
  updated_at: string
}

export interface CriterionQuestionRow {
  id: string
  criterion_id: string
  position: number
  prompt: string
  weight: number
  created_at: string
  updated_at: string
}

export interface ExpectedJurorRow {
  id: string
  voting_id: string
  full_name: string
  name_key: string
  evaluator_profile: 'banca' | 'mentores' | 'gestores'
  created_at: string
  updated_at: string
}

export interface JuryParticipantRow {
  id: string
  voting_id: string
  full_name: string
  name_key: string
  evaluator_profile: 'banca' | 'mentores' | 'gestores'
  project_name: string | null
  concluded_at: string | null
  expected_juror_id: string | null
  created_at: string
  updated_at: string
}

export interface EvaluationRow {
  id: string
  voting_id: string
  group_id: string
  jury_participant_id: string
  submitted_at: string
  is_locked: boolean
  created_at: string
  updated_at: string
}

export interface EvaluationScoreRow {
  id: string
  evaluation_id: string
  criterion_id: string
  score: number | null
  abstained: boolean
  prompt_text: string
  justification: string
  origin: 'manual'
  created_at: string
}

export interface EvaluationScoreItemRow {
  id: string
  evaluation_score_id: string
  item_key: string
  label: string
  score: number
  weight: number
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: Partial<ProfileRow> & Pick<ProfileRow, 'id' | 'email'>
        Update: Partial<ProfileRow>
        Relationships: []
      }
      admin_emails: {
        Row: AdminEmailRow
        Insert: Pick<AdminEmailRow, 'email'> & Partial<Omit<AdminEmailRow, 'email'>>
        Update: Partial<AdminEmailRow>
        Relationships: []
      }
      votings: {
        Row: VotingRow
        Insert: Omit<VotingRow, 'id' | 'created_at' | 'updated_at'> &
          Partial<Pick<VotingRow, 'id' | 'created_at' | 'updated_at'>>
        Update: Partial<VotingRow>
        Relationships: []
      }
      groups: {
        Row: GroupRow
        Insert: Omit<GroupRow, 'id' | 'created_at' | 'updated_at'> &
          Partial<Pick<GroupRow, 'id' | 'created_at' | 'updated_at'>>
        Update: Partial<GroupRow>
        Relationships: []
      }
      criteria: {
        Row: CriterionRow
        Insert: Omit<CriterionRow, 'id' | 'created_at' | 'updated_at'> &
          Partial<Pick<CriterionRow, 'id' | 'created_at' | 'updated_at'>>
        Update: Partial<CriterionRow>
        Relationships: []
      }
      jury_participants: {
        Row: JuryParticipantRow
        Insert: Omit<JuryParticipantRow, 'id' | 'created_at' | 'updated_at'> &
          Partial<Pick<JuryParticipantRow, 'id' | 'created_at' | 'updated_at'>>
        Update: Partial<JuryParticipantRow>
        Relationships: []
      }
      evaluations: {
        Row: EvaluationRow
        Insert: Omit<EvaluationRow, 'id' | 'created_at' | 'updated_at' | 'submitted_at'> &
          Partial<Pick<EvaluationRow, 'id' | 'created_at' | 'updated_at' | 'submitted_at'>>
        Update: Partial<EvaluationRow>
        Relationships: []
      }
      evaluation_scores: {
        Row: EvaluationScoreRow
        Insert: Omit<EvaluationScoreRow, 'id' | 'created_at'> &
          Partial<Pick<EvaluationScoreRow, 'id' | 'created_at'>>
        Update: Partial<EvaluationScoreRow>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_admin_email: {
        Args: { check_email: string }
        Returns: boolean
      }
      begin_admin_login: {
        Args: { check_email: string }
        Returns: string
      }
      current_user_is_admin: {
        Args: Record<string, never>
        Returns: boolean
      }
      reset_voting_results: {
        Args: { target_voting_id: string }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
