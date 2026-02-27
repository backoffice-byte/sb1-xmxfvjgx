/*
  # Add Missing Foreign Key Indexes

  This migration adds indexes to all foreign key columns that were missing them.
  Foreign key indexes are critical for:
  - Query performance when joining tables
  - Cascade delete/update performance
  - Referential integrity checks

  ## Changes
  
  1. Action Follow-Ups
    - Add index on action_id
    - Add index on created_by
  
  2. Action Notifications
    - Add index on action_id
  
  3. Audit Monthly Summary
    - Add index on imported_by
  
  4. Corrective Actions
    - Add index on consultant_id
    - Add index on created_by
    - Add index on mentoring_session_id
  
  5. Email Logs
    - Add index on recipient_id
  
  6. Feedback Actions
    - Add index on feedback_id
    - Add index on supervisor_id
  
  7. Goals
    - Add index on created_by
  
  8. Mentoring Sessions
    - Add index on evaluated_by
    - Add index on mentor_id
  
  9. Monitoring Evaluations
    - Add index on consultant_id
    - Add index on evaluator_id
  
  10. Monitoring Items
    - Add index on category_id
  
  11. Monitoring Scores
    - Add index on evaluation_id
    - Add index on item_id
  
  12. Occurrences
    - Add index on related_audit_id
  
  13. Onboarding Checklist Items
    - Add index on completed_by
    - Add index on training_id
  
  14. Onboarding Supervisor Feedbacks
    - Add index on supervisor_id
  
  15. Onboarding Team Forms
    - Add index on filled_by
  
  16. Quality Audits
    - Add index on auditor_id
  
  17. Quality Feedbacks
    - Add index on audit_id
  
  18. Recognition Wall
    - Add index on created_by
  
  19. Recognitions
    - Add index on consultant_id
    - Add index on created_by
  
  20. Sales Quality Audit History
    - Add index on changed_by_id
    - Add index on deal_win_id
  
  21. Sales Quality Audits
    - Add index on auditor_id
  
  22. System Modules
    - Add index on parent_module_id
  
  23. Training Participations
    - Add index on consultant_id
  
  24. Trainings
    - Add index on created_by
*/

-- Action Follow-Ups
CREATE INDEX IF NOT EXISTS idx_action_follow_ups_action_id ON public.action_follow_ups(action_id);
CREATE INDEX IF NOT EXISTS idx_action_follow_ups_created_by ON public.action_follow_ups(created_by);

-- Action Notifications
CREATE INDEX IF NOT EXISTS idx_action_notifications_action_id ON public.action_notifications(action_id);

-- Audit Monthly Summary
CREATE INDEX IF NOT EXISTS idx_audit_monthly_summary_imported_by ON public.audit_monthly_summary(imported_by);

-- Corrective Actions
CREATE INDEX IF NOT EXISTS idx_corrective_actions_consultant_id ON public.corrective_actions(consultant_id);
CREATE INDEX IF NOT EXISTS idx_corrective_actions_created_by ON public.corrective_actions(created_by);
CREATE INDEX IF NOT EXISTS idx_corrective_actions_mentoring_session_id ON public.corrective_actions(mentoring_session_id);

-- Email Logs
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient_id ON public.email_logs(recipient_id);

-- Feedback Actions
CREATE INDEX IF NOT EXISTS idx_feedback_actions_feedback_id ON public.feedback_actions(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feedback_actions_supervisor_id ON public.feedback_actions(supervisor_id);

-- Goals
CREATE INDEX IF NOT EXISTS idx_goals_created_by ON public.goals(created_by);

-- Mentoring Sessions
CREATE INDEX IF NOT EXISTS idx_mentoring_sessions_evaluated_by ON public.mentoring_sessions(evaluated_by);
CREATE INDEX IF NOT EXISTS idx_mentoring_sessions_mentor_id ON public.mentoring_sessions(mentor_id);

-- Monitoring Evaluations
CREATE INDEX IF NOT EXISTS idx_monitoring_evaluations_consultant_id ON public.monitoring_evaluations(consultant_id);
CREATE INDEX IF NOT EXISTS idx_monitoring_evaluations_evaluator_id ON public.monitoring_evaluations(evaluator_id);

-- Monitoring Items
CREATE INDEX IF NOT EXISTS idx_monitoring_items_category_id ON public.monitoring_items(category_id);

-- Monitoring Scores
CREATE INDEX IF NOT EXISTS idx_monitoring_scores_evaluation_id ON public.monitoring_scores(evaluation_id);
CREATE INDEX IF NOT EXISTS idx_monitoring_scores_item_id ON public.monitoring_scores(item_id);

-- Occurrences
CREATE INDEX IF NOT EXISTS idx_occurrences_related_audit_id ON public.occurrences(related_audit_id);

-- Onboarding Checklist Items
CREATE INDEX IF NOT EXISTS idx_onboarding_checklist_items_completed_by ON public.onboarding_checklist_items(completed_by);
CREATE INDEX IF NOT EXISTS idx_onboarding_checklist_items_training_id ON public.onboarding_checklist_items(training_id);

-- Onboarding Supervisor Feedbacks
CREATE INDEX IF NOT EXISTS idx_onboarding_supervisor_feedbacks_supervisor_id ON public.onboarding_supervisor_feedbacks(supervisor_id);

-- Onboarding Team Forms
CREATE INDEX IF NOT EXISTS idx_onboarding_team_forms_filled_by ON public.onboarding_team_forms(filled_by);

-- Quality Audits
CREATE INDEX IF NOT EXISTS idx_quality_audits_auditor_id ON public.quality_audits(auditor_id);

-- Quality Feedbacks
CREATE INDEX IF NOT EXISTS idx_quality_feedbacks_audit_id ON public.quality_feedbacks(audit_id);

-- Recognition Wall
CREATE INDEX IF NOT EXISTS idx_recognition_wall_created_by ON public.recognition_wall(created_by);

-- Recognitions
CREATE INDEX IF NOT EXISTS idx_recognitions_consultant_id ON public.recognitions(consultant_id);
CREATE INDEX IF NOT EXISTS idx_recognitions_created_by ON public.recognitions(created_by);

-- Sales Quality Audit History
CREATE INDEX IF NOT EXISTS idx_sales_quality_audit_history_changed_by_id ON public.sales_quality_audit_history(changed_by_id);
CREATE INDEX IF NOT EXISTS idx_sales_quality_audit_history_deal_win_id ON public.sales_quality_audit_history(deal_win_id);

-- Sales Quality Audits
CREATE INDEX IF NOT EXISTS idx_sales_quality_audits_auditor_id ON public.sales_quality_audits(auditor_id);

-- System Modules
CREATE INDEX IF NOT EXISTS idx_system_modules_parent_module_id ON public.system_modules(parent_module_id);

-- Training Participations
CREATE INDEX IF NOT EXISTS idx_training_participations_consultant_id ON public.training_participations(consultant_id);

-- Trainings
CREATE INDEX IF NOT EXISTS idx_trainings_created_by ON public.trainings(created_by);