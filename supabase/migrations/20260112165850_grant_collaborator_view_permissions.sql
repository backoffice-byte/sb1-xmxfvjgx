/*
  # Grant permissions to collaborator_consolidated_stats view

  1. Problem
    - Users cannot access the collaborator_consolidated_stats view
    - Need to grant SELECT permissions to authenticated users

  2. Solution
    - Grant SELECT permissions on the view to authenticated users
*/

-- Grant SELECT permission on the view to authenticated users
GRANT SELECT ON collaborator_consolidated_stats TO authenticated;
