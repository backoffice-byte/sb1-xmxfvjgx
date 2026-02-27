/*
  # Allow authenticated users to create monitoring evaluations
  
  1. Problem
    - Current RLS policy only allows admin, supervisor, qualidade roles
    - Any authenticated user should be able to create monitoring evaluations
    - The evaluator_id will track who created the evaluation
    
  2. Solution
    - Update INSERT policy to allow all authenticated users
    - Keep SELECT, UPDATE, DELETE restricted to specific roles
*/

DROP POLICY IF EXISTS "monitoring_evaluations_insert" ON public.monitoring_evaluations;

CREATE POLICY "monitoring_evaluations_insert" ON public.monitoring_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (true);
