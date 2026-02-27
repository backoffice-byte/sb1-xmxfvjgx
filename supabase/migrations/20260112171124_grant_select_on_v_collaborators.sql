/*
  # Grant SELECT permissions on v_collaborators view

  1. Security
    - Grant SELECT permission on v_collaborators view to authenticated users
    - The view will respect the RLS policies of underlying tables (profiles and consultants)
*/

-- Grant SELECT on v_collaborators to authenticated users
GRANT SELECT ON v_collaborators TO authenticated;
