/*
  # Allow authenticated users to create monitoring scores
  
  1. Problem
    - Current RLS policy only allows admin, supervisor, qualidade roles
    - When creating a monitoring evaluation, we also insert scores
    - Any authenticated user should be able to create monitoring scores
    
  2. Solution
    - Update INSERT policy to allow all authenticated users
    - Keep SELECT, DELETE restricted to specific roles
*/

DROP POLICY IF EXISTS "monitoring_scores_insert" ON public.monitoring_scores;

CREATE POLICY "monitoring_scores_insert" ON public.monitoring_scores
  FOR INSERT TO authenticated
  WITH CHECK (true);
