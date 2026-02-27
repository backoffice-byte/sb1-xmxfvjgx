/*
  # Corrigir política de UPDATE para incluir supervisores

  1. Alterações
    - Remove política antiga de UPDATE
    - Cria nova política permitindo supervisor, administrador e qualidade
*/

DROP POLICY IF EXISTS "trainings_update_authorized" ON trainings;

CREATE POLICY "trainings_update_authorized"
  ON trainings
  FOR UPDATE
  TO authenticated
  USING ((auth.jwt() ->> 'role'::text) = ANY (ARRAY['supervisor'::text, 'administrador'::text, 'qualidade'::text]))
  WITH CHECK ((auth.jwt() ->> 'role'::text) = ANY (ARRAY['supervisor'::text, 'administrador'::text, 'qualidade'::text]));