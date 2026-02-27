/*
  # Criar tabela de eventos

  1. Nova Tabela
    - `events`
      - `id` (uuid, primary key)
      - `title` (text) - Título do evento
      - `description` (text) - Descrição
      - `type` (text) - Tipo: Treinamento, Mentoria, Reunião, etc
      - `start_date` (timestamptz) - Data/hora de início
      - `end_date` (timestamptz) - Data/hora de fim
      - `location` (text) - Local do evento
      - `online_link` (text) - Link para evento online
      - `responsible` (text) - Responsável
      - `color` (text) - Cor do evento
      - `created_by` (uuid) - Usuário que criou
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Segurança
    - Enable RLS
    - Políticas para autenticados
*/

CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'Reunião',
  start_date timestamptz NOT NULL,
  end_date timestamptz,
  location text,
  online_link text,
  responsible text NOT NULL,
  color text NOT NULL DEFAULT 'azul',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view all events"
  ON events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create events"
  ON events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own events"
  ON events FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can delete their own events"
  ON events FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

CREATE INDEX IF NOT EXISTS events_start_date_idx ON events(start_date);
CREATE INDEX IF NOT EXISTS events_created_by_idx ON events(created_by);
