/*
  # Create Metrics System Tables

  1. New Tables
    - `metrics`
      - Stores performance metrics with targets and current values
      - Tracks status (dentro_meta, fora_meta, atencao, sem_dados)
      - Supports multiple categories and departments
      - Records consecutive failures for alerts
    
    - `metric_history`
      - Historical record of all metric measurements
      - Tracks who recorded the value and when
      - Stores additional notes and context

  2. Security
    - Enable RLS on both tables
    - Authenticated users can read all metrics
    - Only supervisors and admins can create/update metrics
    - Only supervisors and admins can record values

  3. Indexes
    - Add indexes for frequently queried columns
*/

-- Create metrics table
CREATE TABLE IF NOT EXISTS metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL,
  department text,
  owner_id uuid REFERENCES profiles(id),
  owner_name text,
  unit text DEFAULT '',
  current_value numeric DEFAULT 0,
  previous_value numeric,
  target_value numeric NOT NULL,
  target_type text DEFAULT 'maior_igual',
  target_min numeric,
  target_max numeric,
  status text DEFAULT 'sem_dados',
  trend text DEFAULT 'stable',
  consecutive_failures integer DEFAULT 0,
  is_active boolean DEFAULT true,
  measurement_frequency text DEFAULT 'diario',
  last_measured_at timestamptz,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES profiles(id)
);

-- Create metric_history table
CREATE TABLE IF NOT EXISTS metric_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_id uuid NOT NULL REFERENCES metrics(id) ON DELETE CASCADE,
  value numeric NOT NULL,
  previous_value numeric,
  status text NOT NULL,
  notes text,
  measured_at timestamptz DEFAULT now(),
  measured_by uuid REFERENCES profiles(id),
  measured_by_name text,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_metrics_category ON metrics(category);
CREATE INDEX IF NOT EXISTS idx_metrics_department ON metrics(department);
CREATE INDEX IF NOT EXISTS idx_metrics_status ON metrics(status);
CREATE INDEX IF NOT EXISTS idx_metrics_owner ON metrics(owner_id);
CREATE INDEX IF NOT EXISTS idx_metrics_active ON metrics(is_active);
CREATE INDEX IF NOT EXISTS idx_metric_history_metric ON metric_history(metric_id);
CREATE INDEX IF NOT EXISTS idx_metric_history_date ON metric_history(measured_at);

-- Enable RLS
ALTER TABLE metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE metric_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for metrics
CREATE POLICY "Authenticated users can read metrics"
  ON metrics FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert metrics"
  ON metrics FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IN ('supervisor', 'administrador', 'coordenador')
  );

CREATE POLICY "Supervisors and admins can update metrics"
  ON metrics FOR UPDATE
  TO authenticated
  USING (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IN ('supervisor', 'administrador', 'coordenador')
  );

CREATE POLICY "Admins can delete metrics"
  ON metrics FOR DELETE
  TO authenticated
  USING (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) = 'administrador'
  );

-- RLS Policies for metric_history
CREATE POLICY "Authenticated users can read metric history"
  ON metric_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and admins can insert metric history"
  ON metric_history FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IN ('supervisor', 'administrador', 'coordenador')
  );

-- Function to update metric last_updated timestamp
CREATE OR REPLACE FUNCTION update_metric_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-update last_updated
DROP TRIGGER IF EXISTS trigger_update_metric_timestamp ON metrics;
CREATE TRIGGER trigger_update_metric_timestamp
  BEFORE UPDATE ON metrics
  FOR EACH ROW
  EXECUTE FUNCTION update_metric_timestamp();
