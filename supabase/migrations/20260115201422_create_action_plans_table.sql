/*
  # Create Action Plans Table

  1. New Tables
    - `action_plans`
      - Stores action plans linked to metrics or general improvements
      - Tracks status (pendente, em_andamento, atrasado, concluido)
      - Records priority, responsible person, and progress
      - Supports deadline tracking and completion percentage
    
  2. Security
    - Enable RLS on action_plans table
    - Authenticated users can read all action plans
    - Only supervisors, coordenadores and admins can create/update plans
    - Only admins can delete plans

  3. Indexes
    - Add indexes for frequently queried columns
*/

-- Create action_plans table
CREATE TABLE IF NOT EXISTS action_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  status text DEFAULT 'pendente',
  priority text DEFAULT 'media',
  responsible_id uuid REFERENCES profiles(id),
  responsible_name text,
  area text,
  metric_id uuid REFERENCES metrics(id),
  metric_name text,
  deadline date NOT NULL,
  progress numeric DEFAULT 0,
  total_actions integer DEFAULT 0,
  completed_actions integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_action_plans_status ON action_plans(status);
CREATE INDEX IF NOT EXISTS idx_action_plans_priority ON action_plans(priority);
CREATE INDEX IF NOT EXISTS idx_action_plans_responsible ON action_plans(responsible_id);
CREATE INDEX IF NOT EXISTS idx_action_plans_metric ON action_plans(metric_id);
CREATE INDEX IF NOT EXISTS idx_action_plans_deadline ON action_plans(deadline);

-- Enable RLS
ALTER TABLE action_plans ENABLE ROW LEVEL SECURITY;

-- RLS Policies for action_plans
CREATE POLICY "Authenticated users can read action plans"
  ON action_plans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert action plans"
  ON action_plans FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IN ('supervisor', 'administrador', 'coordenador')
  );

CREATE POLICY "Supervisors and admins can update action plans"
  ON action_plans FOR UPDATE
  TO authenticated
  USING (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IN ('supervisor', 'administrador', 'coordenador')
  );

CREATE POLICY "Admins can delete action plans"
  ON action_plans FOR DELETE
  TO authenticated
  USING (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'administrador'
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_action_plan_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS trigger_update_action_plan_timestamp ON action_plans;
CREATE TRIGGER trigger_update_action_plan_timestamp
  BEFORE UPDATE ON action_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_action_plan_timestamp();
