/**
 * Types for the Planora database, matching supabase/migrations.
 * Hand-written for now. Once the Supabase CLI is set up, regenerate with:
 *   npx supabase gen types typescript --project-id <id> > src/types/database.ts
 */

export type TaskPriority = 'none' | 'low' | 'medium' | 'high'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          timezone: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          timezone?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string | null
          timezone?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          id: string
          user_id: string
          name: string
          color: string
          position: number
          archived_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          color?: string
          position?: number
          archived_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          color?: string
          position?: number
          archived_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          project_id: string | null
          title: string
          description: string
          priority: TaskPriority
          due_at: string | null
          due_has_time: boolean
          completed_at: string | null
          position: number
          recurrence_rule: string | null
          remind_minutes: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          project_id?: string | null
          title: string
          description?: string
          priority?: TaskPriority
          due_at?: string | null
          due_has_time?: boolean
          completed_at?: string | null
          position?: number
          recurrence_rule?: string | null
          remind_minutes?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          project_id?: string | null
          title?: string
          description?: string
          priority?: TaskPriority
          due_at?: string | null
          due_has_time?: boolean
          completed_at?: string | null
          position?: number
          recurrence_rule?: string | null
          remind_minutes?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_project_id_fkey'
            columns: ['project_id']
            isOneToOne: false
            referencedRelation: 'projects'
            referencedColumns: ['id']
          },
        ]
      }
      tags: {
        Row: {
          id: string
          user_id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          id: string
          user_id: string
          endpoint: string
          p256dh: string
          auth: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          endpoint: string
          p256dh: string
          auth: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          endpoint?: string
          p256dh?: string
          auth?: string
          created_at?: string
        }
        Relationships: []
      }
      task_tags: {
        Row: {
          task_id: string
          tag_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          task_id: string
          tag_id: string
          user_id?: string
          created_at?: string
        }
        Update: {
          task_id?: string
          tag_id?: string
          user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'task_tags_task_id_fkey'
            columns: ['task_id']
            isOneToOne: false
            referencedRelation: 'tasks'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'task_tags_tag_id_fkey'
            columns: ['tag_id']
            isOneToOne: false
            referencedRelation: 'tags'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      /** Deletes the signed-in user's account and, by cascade, all of their data. */
      delete_my_account: { Args: Record<string, never>; Returns: undefined }
    }
    Enums: {
      task_priority: TaskPriority
    }
    CompositeTypes: { [_ in never]: never }
  }
}

type Tables = Database['public']['Tables']

export type Profile = Tables['profiles']['Row']
export type Project = Tables['projects']['Row']
export type NewProject = Tables['projects']['Insert']
export type Task = Tables['tasks']['Row']
export type NewTask = Tables['tasks']['Insert']
export type TaskUpdate = Tables['tasks']['Update']
export type Tag = Tables['tags']['Row']
export type TaskTag = Tables['task_tags']['Row']
