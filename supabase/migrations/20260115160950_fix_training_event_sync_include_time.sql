/*
  # Fix training to event sync to include training_time

  1. Problem
    - The sync_training_to_event function was only using training_date (date only)
    - This caused all training events to show at midnight (00:00) instead of actual training time
    - training_time column was being ignored in the synchronization

  2. Solution
    - Update the function to combine training_date + training_time
    - If training_time is null, default to 09:00:00
    - This will correctly sync training events with their scheduled time

  3. Changes
    - Modify sync_training_to_event() function to include training_time
    - Update all existing training events to use correct time
*/

-- Drop and recreate the function with time support
CREATE OR REPLACE FUNCTION sync_training_to_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF (TG_OP = 'DELETE') THEN
    DELETE FROM events WHERE source_table = 'trainings' AND source_id = OLD.id;
    RETURN OLD;
  ELSIF (TG_OP = 'UPDATE' OR TG_OP = 'INSERT') THEN
    -- Delete existing event for this training to avoid duplicates
    DELETE FROM events WHERE source_table = 'trainings' AND source_id = NEW.id;
    
    -- Insert new event with correct date+time
    INSERT INTO events (
      id,
      title,
      description,
      type,
      start_date,
      end_date,
      location,
      responsible,
      color,
      created_by,
      source_table,
      source_id
    ) VALUES (
      gen_random_uuid(),
      NEW.title,
      NEW.description,
      'Treinamento',
      (NEW.training_date || ' ' || COALESCE(NEW.training_time, '09:00:00'))::timestamptz,
      CASE 
        WHEN NEW.duration_hours IS NOT NULL 
        THEN ((NEW.training_date || ' ' || COALESCE(NEW.training_time, '09:00:00'))::timestamptz + (NEW.duration_hours || ' hours')::interval)
        ELSE NULL
      END,
      NULL,
      COALESCE(NEW.instructor_name, 'Não definido'),
      'verde',
      NEW.created_by,
      'trainings',
      NEW.id
    );
    
    RETURN NEW;
  END IF;
END;
$$;

-- Update all existing training events to use correct time
UPDATE events e
SET 
  start_date = (t.training_date || ' ' || COALESCE(t.training_time, '09:00:00'))::timestamptz,
  end_date = CASE 
    WHEN t.duration_hours IS NOT NULL 
    THEN ((t.training_date || ' ' || COALESCE(t.training_time, '09:00:00'))::timestamptz + (t.duration_hours || ' hours')::interval)
    ELSE NULL
  END,
  updated_at = now()
FROM trainings t
WHERE e.source_table = 'trainings' 
  AND e.source_id = t.id;
